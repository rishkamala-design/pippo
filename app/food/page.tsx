"use client";
import { useEffect, useState } from "react";
import FoodPup from "@/components/FoodPup";
import { useApp, WebFood } from "@/lib/store";
import { api } from "@/lib/api";

type Food = { id: number; name: string; serving: string; calories: number; protein: number };

const r1 = (n: number) => Math.round(n * 10) / 10;

function WebCard({ f, onAdd }: { f: WebFood; onAdd: (grams: number) => void }) {
  const [grams, setGrams] = useState(f.serving ? parseServing(f.serving) : 100);
  const k = (Number(grams) || 0) / 100;
  return (
    <li className="card">
      <div className="row-between" style={{ alignItems: "flex-start" }}>
        <div className="grow">
          <p style={{ margin: 0, fontSize: 24 }}>{f.name}</p>
          <p className="mute small" style={{ margin: "2px 0 0" }}>{f.brand ? `${f.brand} · ` : ""}per 100 g: {Math.round(f.calories)} kcal · {r1(f.protein)} g protein</p>
        </div>
        <span className="tag tag-grey">{f.source}</span>
      </div>
      <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
        <label className="row" style={{ gap: 4 }}>
          <input className="field num" type="number" min={1} max={2000} value={grams} aria-label={`Grams of ${f.name}`} onChange={(e) => setGrams(Number(e.target.value))} />
          <span>g</span>
        </label>
        <span className="grow small">= <b>{Math.round(f.calories * k)}</b> kcal · <b>{r1(f.protein * k)}</b> g protein · {r1(f.carbs * k)} g carbs · {r1(f.fat * k)} g fat</span>
        <button className="btn btn-sm btn-mint" disabled={!(k > 0)} onClick={() => onAdd(Number(grams))}>Add</button>
      </div>
    </li>
  );
}
function parseServing(s: string) { const m = /(\d+(\.\d+)?)/.exec(s); const n = m ? Number(m[1]) : 100; return n >= 5 && n <= 1000 ? Math.round(n) : 100; }

export default function FoodPage() {
  const { s, logFood, logWebFood, removeFood } = useApp();
  const [q, setQ] = useState("");
  const [local, setLocal] = useState<Food[]>([]);
  const [web, setWeb] = useState<WebFood[]>([]);
  const [webState, setWebState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const total = s.foods.reduce((a, f) => a + f.kcal, 0);
  const protein = r1(s.foods.reduce((a, f) => a + (f.protein ?? 0), 0));

  useEffect(() => {
    const t = setTimeout(() => api<Food[]>(`/api/food/search?q=${encodeURIComponent(q)}`).then(setLocal).catch(() => setLocal([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  // Anything you type is looked up on the internet (USDA FoodData Central + Open Food Facts) via our API.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setWeb([]); setWebState("idle"); return; }
    setWebState("loading");
    let stale = false;
    const t = setTimeout(() => {
      api<WebFood[]>(`/api/food/web?q=${encodeURIComponent(term)}`)
        .then((r) => { if (!stale) { setWeb(r); setWebState("done"); } })
        .catch(() => { if (!stale) { setWeb([]); setWebState("error"); } });
    }, 550);
    return () => { stale = true; clearTimeout(t); };
  }, [q]);

  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="stack center" style={{ gap: 12 }}>
        <FoodPup />
        <h1>What did you eat?</h1>
      </section>

      <label className="block">
        <span className="sr-only">Search any food</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try paneer, banana, whey" className="field" />
      </label>

      {local.length > 0 && <h2>My pantry</h2>}
      <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {local.map((f) => (
          <li key={f.id} className="card row-between">
            <div><p style={{ margin: 0, fontSize: 24 }}>{f.name}</p><p className="mute small" style={{ margin: 0 }}>{f.serving} · {f.calories} kcal · {f.protein} g protein</p></div>
            <button className="btn btn-sm" onClick={() => logFood(f.id)}>Add</button>
          </li>
        ))}
      </ul>

      {q.trim().length >= 2 && (
        <>
          <h2>From the web</h2>
          {webState === "loading" && <p className="card mute">Pippo is sniffing around the internet...</p>}
          {webState === "error" && <p className="card">Couldn&apos;t reach the food databases right now. Try again in a moment.</p>}
          {webState === "done" && web.length === 0 && <p className="card">Nothing found for &quot;{q.trim()}&quot;. Try a simpler word.</p>}
          <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {web.map((f, i) => (
              <WebCard key={`${f.source}-${f.name}-${i}`} f={f} onAdd={(grams) => {
                const k = grams / 100;
                logWebFood({ name: f.name.slice(0, 120), source: f.source, grams, calories: Math.round(f.calories * k), protein: r1(f.protein * k), carbs: r1(f.carbs * k), fat: r1(f.fat * k) });
              }} />
            ))}
          </ul>
        </>
      )}

      <section className="card card-hi">
        <h2>Today</h2>
        <div className="grid2" style={{ margin: "10px 0" }}>
          <div><p className="num-big">{total}</p><p className="mute small">kcal</p></div>
          <div><p className="num-big" style={{ color: "var(--mint)" }}>{protein}</p><p className="mute small">g protein</p></div>
        </div>
        {s.foods.length === 0 ? <p className="mute" style={{ margin: 0 }}>Nothing logged yet.</p> : <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{s.foods.map((f) => (
          <li key={f.id} className="row-between" style={{ borderTop: "4px dotted var(--rim)", padding: "8px 0" }}>
            <span>{f.name}: {f.kcal} kcal{f.protein ? `, ${f.protein} g protein` : ""}</span>
            <button className="chip" style={{ padding: "6px 8px" }} aria-label={`Remove ${f.name}`} onClick={() => removeFood(f.id)}>X</button>
          </li>
        ))}</ul>}
      </section>
    </div>
  );
}
