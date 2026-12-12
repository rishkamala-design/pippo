"""Pippo API (FastAPI). Each call runs as the signed-in user, so Supabase row level security keeps data private."""
import os
import re
import secrets
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from typing import Literal, Optional
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

try:
    from dotenv import load_dotenv
    load_dotenv(".env.local")
except ImportError:
    pass

URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")

# Simple process-local abuse protection. Deploying multiple replicas adds shared
# enforcement, such as Redis or an edge provider, on top of this baseline.
_rate_buckets: dict[str, list[float]] = {}
RATE_LIMIT_REQUESTS = int(os.environ.get("API_RATE_LIMIT_REQUESTS", "120"))
RATE_LIMIT_WINDOW_SECONDS = 60


# ---------- database + auth ----------
class Ctx:
    def __init__(self, uid: str, auth: str, today: date):
        self.uid, self.today, self.me = uid, today, f"eq.{uid}"
        self.h = {"apikey": KEY, "Authorization": auth, "Content-Type": "application/json"}

    def q(self, method, table, params=None, body=None, prefer="return=representation"):
        r = httpx.request(method, f"{URL}/rest/v1/{table}", headers={**self.h, "Prefer": prefer},
                          params=params, json=body, timeout=20)
        if r.status_code >= 400:
            raise HTTPException(502, "Database request failed")
        return r.json() if r.text else []


def auth(authorization: str = Header(default=""), x_client_date: str = Header(default="")):
    if not URL or not KEY:
        raise HTTPException(503, "Authentication is not configured")
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in first")
    try:
        r = httpx.get(f"{URL}/auth/v1/user", headers={"apikey": KEY, "Authorization": authorization}, timeout=10)
    except httpx.RequestError:
        raise HTTPException(503, "Authentication service unavailable")
    if r.status_code != 200:
        raise HTTPException(401, "Session expired. Sign in again.")
    try:
        today = date.fromisoformat(x_client_date)  # the user's local date, sent by the browser
    except ValueError:
        today = date.today()
    return Ctx(r.json()["id"], authorization, today)


# ---------- game rules ----------
def xp_for_level(n): return round(100 * n ** 1.4)
def workout_xp(minutes): return min(50, max(20, 20 + minutes))
def stage_from_level(l): return 4 if l >= 15 else 3 if l >= 10 else 2 if l >= 6 else 1 if l >= 3 else 0
def bad_day(c): return c["energy"] <= 2 or c["sleep"] <= 2 or c["soreness"] >= 4


def level_from_xp(xp):
    lvl = 1
    while xp >= xp_for_level(lvl):
        lvl += 1
    return lvl


def recommended_type(c):
    if bad_day(c): return "bad_day"
    if c["mood"] in ("stressed", "calm"): return "calm"
    if c["mood"] == "energized": return "energetic"
    return "quick"


WORKOUT_DIFFICULTY = {
    "bd1": "beginner", "bd2": "beginner", "bd3": "beginner",
    "c1": "beginner", "c2": "steady", "c3": "steady",
    "e1": "steady", "e2": "advanced", "e3": "advanced",
    "e4": "advanced", "q1": "beginner", "q2": "steady", "q3": "steady",
    "q4": "beginner", "q5": "steady", "q6": "advanced",
}


def workout_difficulty(workout):
    """Keep older databases useful while newer seeds can store difficulty directly."""
    return workout.get("difficulty") or WORKOUT_DIFFICULTY.get(workout["id"], "beginner")


def profile(c): return c.q("GET", "profiles", {"id": c.me})[0]


def today_check_in(c):
    rows = c.q("GET", "check_ins", {"user_id": c.me, "date": f"eq.{c.today}"})
    return rows[0] if rows else None


def add_xp(c, amount):
    p = profile(c)
    xp = p["xp_total"] + amount
    lvl = level_from_xp(xp)
    c.q("PATCH", "profiles", {"id": c.me}, {"xp_total": xp, "level": lvl, "pippo_stage": stage_from_level(lvl)})
    return lvl > p["level"], lvl


def award(c, code):
    c.q("POST", "user_badges", {"on_conflict": "user_id,badge_code"},
        [{"user_id": c.uid, "badge_code": code}], "resolution=ignore-duplicates,return=minimal")


def touch_streak(c):
    """Forgiving streak: missed days spend rest tokens. The streak pauses, it never resets to zero."""
    rows = c.q("GET", "streaks", {"user_id": c.me})
    st = rows[0] if rows else {"current": 0, "longest": 0, "last_active_date": None}
    if st["last_active_date"] == str(c.today):
        return st["current"]
    tokens = profile(c)["rest_tokens"]
    if st["last_active_date"]:
        missed = (c.today - date.fromisoformat(st["last_active_date"])).days - 1
        if missed > 0:
            tokens = max(0, tokens - missed)
    cur = st["current"] + 1
    if cur % 7 == 0:
        tokens = min(3, tokens + 1)
    c.q("POST", "streaks", {"on_conflict": "user_id"},
        [{"user_id": c.uid, "current": cur, "longest": max(cur, st["longest"]), "last_active_date": str(c.today)}],
        "resolution=merge-duplicates,return=minimal")
    c.q("PATCH", "profiles", {"id": c.me}, {"rest_tokens": tokens}, "return=minimal")
    return cur


def food_row(f):
    """A logged food: either a row from our foods table, or a snapshot of something found on the web."""
    if f.get("foods"):
        k = float(f["servings"])
        return {"id": f["id"], "name": f["foods"]["name"], "kcal": round(f["foods"]["calories"] * k),
                "protein": round(float(f["foods"]["protein"]) * k, 1)}
    return {"id": f["id"], "name": f.get("name") or "Food", "kcal": round(f.get("calories") or 0),
            "protein": round(float(f.get("protein") or 0), 1)}


def build_state(c):
    p = profile(c)
    st = (c.q("GET", "streaks", {"user_id": c.me}) or [{}])[0]
    badges = [b["badge_code"] for b in c.q("GET", "user_badges", {"user_id": c.me})]
    ci = today_check_in(c)
    try:  # needs migration 0003 (web foods are stored as a snapshot on the log row)
        foods = c.q("GET", "food_logs", {"user_id": c.me, "date": f"eq.{c.today}", "order": "created_at",
                    "select": "id,servings,name,calories,protein,foods(name,calories,protein)"})
    except HTTPException:
        foods = c.q("GET", "food_logs", {"user_id": c.me, "date": f"eq.{c.today}", "select": "id,servings,foods(name,calories,protein)"})
    return {
        "xp": p["xp_total"], "level": p["level"], "stage": p["pippo_stage"], "restTokens": p["rest_tokens"],
        "streak": st.get("current", 0), "lastActive": st.get("last_active_date"), "badges": badges,
        "checkIn": ci and {"date": ci["date"], "mood": ci["mood"], "energy": ci["energy"], "sleep": ci["sleep"],
                           "soreness": ci["soreness"], "pain": ci["pain_areas"]},
        "foods": [food_row(f) for f in foods],
    }


# ---------- routes ----------
r = APIRouter(prefix="/api")


@r.get("/state")
def state(c: Ctx = Depends(auth)):
    return build_state(c)


class CheckInIn(BaseModel):
    mood: Literal["happy", "calm", "stressed", "energized", "low"]
    energy: int = Field(ge=1, le=5)
    sleep: int = Field(ge=1, le=5)
    soreness: int = Field(ge=1, le=5)
    pain: list[str] = []


@r.post("/check-in")
def check_in(b: CheckInIn, c: Ctx = Depends(auth)):
    first = today_check_in(c) is None
    pain = [item.strip() for item in b.pain if item.strip()][:12]
    c.q("POST", "check_ins", {"on_conflict": "user_id,date"},
        [{"user_id": c.uid, "date": str(c.today), "mood": b.mood, "energy": b.energy, "sleep": b.sleep,
          "soreness": b.soreness, "pain_areas": pain}], "resolution=merge-duplicates,return=minimal")
    if first:
        add_xp(c, 5)
    award(c, "first_checkin")
    return build_state(c)


@r.get("/workouts/recommend")
def recommend(time: Optional[int] = None, equipment: Optional[str] = None, difficulty: Optional[str] = None, c: Ctx = Depends(auth)):
    ci = today_check_in(c)
    pain = set(ci["pain_areas"]) if ci else set()
    bad = bool(ci) and bad_day(ci)
    names = {e["id"]: e["name"] for e in c.q("GET", "exercises", {"select": "id,name"})}
    rows = c.q("GET", "workouts", {"select": "*,workout_exercises(position,exercises(impact_areas,name,swap_ids))",
                                   "order": "duration_min"})
    out = []
    for w in rows:
        exs = []
        for we in sorted(w["workout_exercises"], key=lambda x: x["position"]):
            e = we["exercises"]
            swap = pain & set(e["impact_areas"]) and e["swap_ids"]
            exs.append({"name": names[e["swap_ids"][0]] if swap else e["name"], "swapped": bool(swap)})
        out.append({"id": w["id"], "title": w["title"], "type": w["type"], "min": w["duration_min"],
                    "difficulty": workout_difficulty(w), "equipment": w["equipment"], "xp": workout_xp(w["duration_min"]), "exercises": exs})
    if time or equipment or difficulty:
        out = [w for w in out if (not time or w["min"] <= time) and (not equipment or w["equipment"] == equipment)
               and (not difficulty or w["difficulty"] == difficulty)
               and (not bad or w["type"] == "bad_day" or w["min"] <= 10)]
    else:
        want = recommended_type(ci) if ci else "quick"
        out = [w for w in out if w["type"] == want]
    return {"badDay": bad, "workouts": out}


class DoneIn(BaseModel):
    rating: int = Field(ge=1, le=5)


@r.post("/workouts/{workout_id}/complete")
def complete(workout_id: str, b: DoneIn, c: Ctx = Depends(auth)):
    rows = c.q("GET", "workouts", {"id": f"eq.{workout_id}"})
    if not rows:
        raise HTTPException(404, "Workout not found")
    w = rows[0]
    xp = workout_xp(w["duration_min"])
    streak = touch_streak(c)
    c.q("POST", "workout_logs", None, [{"user_id": c.uid, "workout_id": w["id"], "date": str(c.today),
                                        "completed": True, "felt_rating": b.rating, "xp_earned": xp}], "return=minimal")
    leveled, lvl = add_xp(c, xp)
    award(c, "first_workout")
    if streak >= 3: award(c, "streak3")
    if w["type"] == "bad_day": award(c, "gentle_day")
    msg = f"Level {lvl}! Pippo is so proud." if leveled else f"+{xp} XP. You showed up, and that counts."
    return {"state": build_state(c), "message": msg}


@r.get("/food/search")
def food_search(q: str = "", c: Ctx = Depends(auth)):
    p = {"order": "name", "limit": "30"}
    clean = re.sub(r"[^\w\s-]", "", q).strip()
    if clean:
        p["name"] = f"ilike.*{clean}*"
    return c.q("GET", "foods", p)


class FoodIn(BaseModel):
    food_id: int
    servings: float = Field(default=1, gt=0, le=20)


@r.post("/food/log")
def food_log(b: FoodIn, c: Ctx = Depends(auth)):
    c.q("POST", "food_logs", None, [{"user_id": c.uid, "food_id": b.food_id, "servings": b.servings,
                                     "date": str(c.today)}], "return=minimal")
    return build_state(c)


@r.delete("/food/log/{log_id}")
def food_delete(log_id: UUID, c: Ctx = Depends(auth)):
    c.q("DELETE", "food_logs", {"id": f"eq.{log_id}", "user_id": c.me}, prefer="return=minimal")
    return build_state(c)


@r.get("/summary/weekly")
def weekly(c: Ctx = Depends(auth)):
    start = c.today - timedelta(days=6)
    since = str(c.today - timedelta(days=13))
    logs = c.q("GET", "workout_logs", {"user_id": c.me, "date": f"gte.{since}", "select": "date,felt_rating,xp_earned,workouts(type,duration_min)"})
    moods = {x["date"]: x["mood"] for x in c.q("GET", "check_ins", {"user_id": c.me, "date": f"gte.{start}", "select": "date,mood"})}
    mine = [l for l in logs if l["date"] >= str(start)]
    prev = [l for l in logs if l["date"] < str(start)]
    by_type, by_mood = {}, {}
    for l in mine:
        by_type.setdefault(l["workouts"]["type"], []).append(l["felt_rating"] or 3)
        if l["date"] in moods:
            by_mood[moods[l["date"]]] = by_mood.get(moods[l["date"]], 0) + 1
    ranked = sorted(((t, sum(v) / len(v)) for t, v in by_type.items()), key=lambda x: -x[1])
    daily = []
    for i in range(7):
        d = start + timedelta(days=i)
        day = [l for l in mine if l["date"] == str(d)]
        rated = [l["felt_rating"] for l in day if l["felt_rating"]]
        daily.append({"date": str(d), "day": d.strftime("%a"), "workouts": len(day),
                      "minutes": sum(l["workouts"]["duration_min"] for l in day), "xp": sum(l["xp_earned"] for l in day),
                      "rating": round(sum(rated) / len(rated)) if rated else None})
    st = (c.q("GET", "streaks", {"user_id": c.me}) or [{}])[0]
    days = list(dict.fromkeys(date.fromisoformat(l["date"]).strftime("%A") for l in mine))
    return {"count": len(mine), "xp": sum(l["xp_earned"] for l in mine), "days": days, "moods": by_mood,
            "best": {"type": ranked[0][0], "avg": round(ranked[0][1], 1)} if ranked else None,
            "daily": daily, "prevCount": len(prev), "prevXp": sum(l["xp_earned"] for l in prev), "streak": st.get("current", 0)}


# ---------- food: search the internet ----------
# USDA FoodData Central covers generic foods (set USDA_API_KEY for a higher limit; DEMO_KEY works for light use).
# Open Food Facts covers packaged products. Both return values per 100 g, which the app scales to what you ate.
USDA_KEY = os.environ.get("USDA_API_KEY", "DEMO_KEY")


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _usda(q: str):
    r = httpx.get("https://api.nal.usda.gov/fdc/v1/foods/search", timeout=8, params={
        "query": q, "pageSize": 8, "api_key": USDA_KEY, "dataType": "Foundation,SR Legacy,Survey (FNDDS)"})
    r.raise_for_status()
    out = []
    for f in r.json().get("foods", []):
        n = {}
        for x in f.get("foodNutrients", []):
            n[str(x.get("nutrientNumber"))] = x.get("value")
        protein, carbs, fat = _num(n.get("203")), _num(n.get("205")), _num(n.get("204"))
        kcal = _num(n.get("208")) or _num(n.get("957")) or _num(n.get("958"))
        if kcal is None and None not in (protein, carbs, fat):
            kcal = 4 * protein + 4 * carbs + 9 * fat
        if kcal is None:
            continue
        out.append({"source": "USDA", "name": str(f.get("description", "")).title()[:120], "calories": round(kcal),
                    "protein": round(protein or 0, 1), "carbs": round(carbs or 0, 1), "fat": round(fat or 0, 1)})
    return out


def _off(q: str):
    r = httpx.get("https://world.openfoodfacts.org/cgi/search.pl", timeout=8, headers={"User-Agent": "Pippo/1.0 (student project)"}, params={
        "search_terms": q, "search_simple": 1, "action": "process", "json": 1, "page_size": 8,
        "fields": "product_name,brands,nutriments,serving_quantity"})
    r.raise_for_status()
    out = []
    for p in r.json().get("products", []):
        n = p.get("nutriments") or {}
        kcal = _num(n.get("energy-kcal_100g"))
        name = (p.get("product_name") or "").strip()
        if not name or kcal is None:
            continue
        sq = _num(p.get("serving_quantity"))
        out.append({"source": "Open Food Facts", "name": name[:120], "brand": (p.get("brands") or "").split(",")[0][:40] or None,
                    "serving": f"{round(sq)} g" if sq else None, "calories": round(kcal),
                    "protein": round(_num(n.get("proteins_100g")) or 0, 1), "carbs": round(_num(n.get("carbohydrates_100g")) or 0, 1),
                    "fat": round(_num(n.get("fat_100g")) or 0, 1)})
    return out


@r.get("/food/web")
def food_web(q: str = "", c: Ctx = Depends(auth)):
    clean = re.sub(r"[^\w\s-]", "", q).strip()[:60]
    if len(clean) < 2:
        return []

    def safe(fn):
        try:
            return fn(clean)
        except Exception:  # one source being down should not hide the other
            return None

    with ThreadPoolExecutor(2) as ex:
        a, b = ex.map(safe, (_usda, _off))
    if a is None and b is None:
        raise HTTPException(502, "Could not reach the food databases")
    seen, merged = set(), []
    for item in (a or [])[:6] + (b or [])[:6]:
        key = (item["name"].lower(), item["calories"])
        if key not in seen:
            seen.add(key)
            merged.append(item)
    return merged


class WebFoodIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    source: str = Field(default="web", max_length=40)
    grams: float = Field(default=100, gt=0, le=3000)
    calories: float = Field(ge=0, le=6000)
    protein: float = Field(ge=0, le=600)
    carbs: float = Field(ge=0, le=1000)
    fat: float = Field(ge=0, le=600)


@r.post("/food/log-web")
def food_log_web(b: WebFoodIn, c: Ctx = Depends(auth)):
    """Needs migration 0003: food_id becomes optional and the log row stores the nutrition snapshot."""
    c.q("POST", "food_logs", None, [{"user_id": c.uid, "servings": 1, "date": str(c.today),
        "name": f"{b.name} ({round(b.grams)} g)", "calories": round(b.calories), "protein": b.protein,
        "carbs": b.carbs, "fat": b.fat, "source": b.source}], "return=minimal")
    return build_state(c)


# ---------- badges + prize shop ----------
# Each badge: earn it once (lifetime goal), keep it active with a rolling 7-day goal. Active badges unlock discounts.
BADGES = [
    dict(code="first_checkin", name="First Check-in", icon="heart", tier="starter", earn="Do one daily check-in.", keep="Check in on at least 2 days a week.", metric="checkins", need=1, keepMetric="week_checkins", keepNeed=2, haveUnit="check-ins", keepUnit="check-ins this week"),
    dict(code="newbie", name="Pup Scout", icon="medal_bronze", tier="bronze", earn="Finish your first workout.", keep="Do at least 1 workout every week.", metric="workouts", need=1, keepMetric="week_workouts", keepNeed=1, haveUnit="workouts", keepUnit="workouts this week"),
    dict(code="streak3", name="Spark Streak", icon="bolt", tier="silver", earn="Reach a 3-day streak.", keep="Do 3 workouts in the last 7 days.", metric="streak", need=3, keepMetric="week_workouts", keepNeed=3, haveUnit="day streak", keepUnit="workouts this week"),
    dict(code="gentle_day", name="Gentle Hero", icon="star", tier="special", earn="Finish a gentle session on a low-energy day.", keep="Do at least 1 workout every week.", metric="gentle", need=1, keepMetric="week_workouts", keepNeed=1, haveUnit="gentle days", keepUnit="workouts this week"),
    dict(code="fuel", name="Fuel Logger", icon="apple", tier="special", earn="Log 5 foods.", keep="Log at least 4 foods in the last 7 days.", metric="foods", need=5, keepMetric="week_foods", keepNeed=4, haveUnit="foods logged", keepUnit="foods this week"),
    dict(code="iron10", name="Iron Pup", icon="medal_gold", tier="gold", earn="Complete 10 workouts.", keep="Do 4 workouts in the last 7 days.", metric="workouts", need=10, keepMetric="week_workouts", keepNeed=4, haveUnit="workouts", keepUnit="workouts this week"),
    dict(code="champ", name="Champion Pup", icon="gem", tier="diamond", earn="Reach level 5.", keep="Do 5 workouts in the last 7 days.", metric="level", need=5, keepMetric="week_workouts", keepNeed=5, haveUnit="level", keepUnit="workouts this week"),
]
# Demo partner offers (prices in INR, MRPs are illustrative). Swap in a real partner API or code pool later.
OFFERS = [
    dict(id="bottle", title="Steel Water Bottle", sprite="waterBottle", badge="first_checkin", discount=10, mrp=499, blurb="1 L insulated bottle."),
    dict(id="shaker", title="Protein Shaker 700ml", sprite="shaker", badge="newbie", discount=20, mrp=399, blurb="Leak-proof with mixer ball."),
    dict(id="gymgloves", title="Padded Gym Gloves", sprite="gymGloves", badge="gentle_day", discount=10, mrp=599, blurb="Grip and wrist support."),
    dict(id="bands", title="Resistance Band Set", sprite="band", badge="streak3", discount=15, mrp=799, blurb="5 levels, carry pouch."),
    dict(id="rope", title="Speed Skipping Rope", sprite="skipRope", badge="streak3", discount=15, mrp=349, blurb="Adjustable steel cable."),
    dict(id="whey", title="Whey Protein 1 kg", sprite="proteinTub", badge="fuel", discount=10, mrp=2499, blurb="24 g protein per scoop."),
    dict(id="mat", title="TPE Yoga Mat 8mm", sprite="yogaMat", badge="iron10", discount=25, mrp=1899, blurb="Anti-slip with carry strap."),
    dict(id="dumbbells", title="Dumbbell Pair 2x5 kg", sprite="dumbbell", badge="iron10", discount=15, mrp=1699, blurb="Rubber-coated hex heads."),
    dict(id="boxing", title="Boxing Gloves", sprite="boxingGloves", badge="champ", discount=30, mrp=1699, blurb="Foam padded, 12 oz."),
    dict(id="tiles", title="Interlocking Floor Tiles", sprite="tiles", badge="champ", discount=25, mrp=1899, blurb="Shock-absorbing, 6 tiles."),
]


def week_start(d):
    return d - timedelta(days=d.weekday())


def reward_stats(c):
    logs = c.q("GET", "workout_logs", {"user_id": c.me, "select": "date,workouts(type)", "limit": "2000"})
    cutoff = str(c.today - timedelta(days=6))
    st = (c.q("GET", "streaks", {"user_id": c.me}) or [{}])[0]
    cis = [x["date"] for x in c.q("GET", "check_ins", {"user_id": c.me, "select": "date", "limit": "2000"})]
    try:
        foods = [x["date"] for x in c.q("GET", "food_logs", {"user_id": c.me, "select": "date", "limit": "2000"})]
    except HTTPException:
        foods = []
    owned = {b["badge_code"] for b in c.q("GET", "user_badges", {"user_id": c.me})}
    return {
        "workouts": len(logs), "week_workouts": sum(1 for l in logs if l["date"] >= cutoff),
        "streak": max(st.get("current", 0), st.get("longest", 0)), "level": profile(c)["level"],
        "checkins": len(cis), "week_checkins": sum(1 for d in cis if d >= cutoff),
        "foods": len(foods), "week_foods": sum(1 for d in foods if d >= cutoff),
        "gentle": sum(1 for l in logs if l["workouts"] and l["workouts"]["type"] == "bad_day"),
        "owned": owned,
    }


def build_rewards(c):
    stats = reward_stats(c)
    try:
        taken = {x["offer_id"]: x["code"] for x in c.q("GET", "redemptions", {"user_id": c.me, "week_start": f"eq.{week_start(c.today)}"})}
    except HTTPException:
        taken = {}  # migration 0003 not run yet
    badges, by_code = [], {}
    for b in BADGES:
        have = stats[b["metric"]]
        earned = have >= b["need"] or b["code"] in stats["owned"]
        kh = stats[b["keepMetric"]]
        row = {k: b[k] for k in ("code", "name", "icon", "tier", "earn", "keep", "haveUnit", "keepUnit")}
        row.update(earned=earned, active=earned and kh >= b["keepNeed"], have=min(have, b["need"]), need=b["need"], keepHave=min(kh, b["keepNeed"]), keepNeed=b["keepNeed"])
        badges.append(row)
        by_code[b["code"]] = row
    offers = []
    for o in OFFERS:
        bd = by_code[o["badge"]]
        offers.append({"id": o["id"], "title": o["title"], "blurb": o["blurb"], "sprite": o["sprite"], "badge": o["badge"], "badgeName": bd["name"],
                       "discount": o["discount"], "mrp": o["mrp"], "price": round(o["mrp"] * (100 - o["discount"]) / 100),
                       "unlocked": bd["active"], "paused": bd["earned"] and not bd["active"], "redeemed": taken.get(o["id"])})
    return {"badges": badges, "offers": offers, "week": {"workouts": stats["week_workouts"], "streak": stats["streak"]}}


@r.get("/rewards")
def rewards(c: Ctx = Depends(auth)):
    return build_rewards(c)


class RedeemIn(BaseModel):
    offer_id: str


@r.post("/rewards/redeem")
def redeem(b: RedeemIn, c: Ctx = Depends(auth)):
    data = build_rewards(c)
    offer = next((o for o in data["offers"] if o["id"] == b.offer_id), None)
    if not offer:
        raise HTTPException(404, "Offer not found")
    if offer["redeemed"]:
        return data
    if not offer["unlocked"]:
        raise HTTPException(403, f"Keep the {offer['badgeName']} badge active to unlock this deal")
    code = f"PIPPO-{offer['id'].upper()[:5]}{offer['discount']}-{secrets.token_hex(16).upper()}"
    c.q("POST", "redemptions", None, [{"user_id": c.uid, "offer_id": offer["id"], "code": code, "week_start": str(week_start(c.today))}], "return=minimal")
    return build_rewards(c)


app = FastAPI(title="Pippo API", docs_url=None, redoc_url=None, openapi_url=None)
allowed_origins = [origin.strip() for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "X-Client-Date"],
)
app.include_router(r)


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        forwarded = request.headers.get("x-forwarded-for", "")
        client_ip = forwarded.split(",", 1)[0].strip() if forwarded else (request.client.host if request.client else "unknown")
        now = time.monotonic()
        bucket = [stamp for stamp in _rate_buckets.get(client_ip, []) if now - stamp < RATE_LIMIT_WINDOW_SECONDS]
        if len(bucket) >= RATE_LIMIT_REQUESTS:
            return Response(
                content='{"detail":"Too many requests"}',
                status_code=429,
                media_type="application/json",
                headers={"Retry-After": str(RATE_LIMIT_WINDOW_SECONDS)},
            )
        bucket.append(now)
        _rate_buckets[client_ip] = bucket

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response
