export type Mood = "happy" | "calm" | "stressed" | "energized" | "low";
export type CheckIn = { date: string; mood: Mood; energy: number; sleep: number; soreness: number; pain: string[] };
export type Expression = "happy" | "sleepy" | "proud" | "cheering" | "calm";
export type Exercise = { name: string; swapped?: boolean };
export type WorkoutType = "bad_day" | "calm" | "energetic" | "quick";
export type WorkoutDifficulty = "beginner" | "steady" | "advanced";
export type Workout = { id: string; title: string; type: WorkoutType; min: number; difficulty: WorkoutDifficulty; equipment: "none" | "dumbbells" | "bands"; xp: number; exercises: Exercise[] };

export const today = () => new Date().toISOString().slice(0, 10);
export const PAIN_AREAS = ["knee", "back", "shoulder", "wrist", "ankle", "neck", "hip"];
export const PAIN_LABELS: Record<string, string> = {
  knee: "Knees",
  back: "Back",
  shoulder: "Shoulders",
  wrist: "Wrists",
  ankle: "Ankles",
  neck: "Neck",
  hip: "Hips",
};
export const STAGES = ["Newcomer", "Warming up", "Regular", "Strong", "Champion"];

export const xpForLevel = (n: number) => Math.round(100 * Math.pow(n, 1.4));
export function levelFromXp(xp: number) {
  let lvl = 1;
  while (xp >= xpForLevel(lvl)) lvl++;
  return lvl;
}
export const stageFromLevel = (l: number) => (l >= 15 ? 4 : l >= 10 ? 3 : l >= 6 ? 2 : l >= 3 ? 1 : 0);
export const workoutXp = (min: number) => Math.min(50, Math.max(20, 20 + min));

export const isBadDay = (c: CheckIn) => c.energy <= 2 || c.sleep <= 2 || c.soreness >= 4;
export function recommendedType(c: CheckIn): WorkoutType {
  if (isBadDay(c)) return "bad_day";
  if (c.mood === "stressed" || c.mood === "calm") return "calm";
  if (c.mood === "energized") return "energetic";
  return "quick";
}
export function expressionFor(c: CheckIn | undefined, justWorkedOut: boolean): Expression {
  if (justWorkedOut) return "cheering";
  if (!c) return "happy";
  if (isBadDay(c)) return "sleepy";
  if (c.mood === "calm" || c.mood === "stressed") return "calm";
  if (c.mood === "energized") return "proud";
  return "happy";
}

export const BADGES: Record<string, string> = {
  first_checkin: "First check-in",
  first_workout: "First workout",
  streak3: "3-day streak",
  gentle_day: "Showed up on a bad day",
};

// Shapes returned by /api/rewards (the badge rules live in api/index.py so there is one source of truth).
export type BadgeInfo = {
  code: string; name: string; icon: string; tier: string; earn: string; keep: string;
  earned: boolean; active: boolean; have: number; need: number; keepHave: number; keepNeed: number; keepUnit: string; haveUnit: string;
};
export type Offer = {
  id: string; title: string; blurb: string; sprite: string; badge: string; badgeName: string; discount: number; mrp: number;
  price: number; unlocked: boolean; paused: boolean; redeemed: string | null;
};
export type Rewards = { badges: BadgeInfo[]; offers: Offer[]; week: { workouts: number; streak: number } };

// Shapes returned by /api/summary/weekly
export type DayStat = { date: string; day: string; workouts: number; minutes: number; xp: number; rating: number | null };
export type Week = {
  count: number; xp: number; days: string[]; moods: Record<string, number>; best: { type: string; avg: number } | null;
  daily: DayStat[]; prevCount: number; prevXp: number; streak: number;
};
