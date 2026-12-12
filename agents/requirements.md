# Pippo Requirements (source of truth)
Owner: requirement-agent. Human instructions are added here as numbered items before work starts.

## Product
Pippo: a pixel-art fitness companion. Daily check-in (mood, energy, sleep, soreness, pain areas) -> gentle, matched workout -> XP, levels, badges, forgiving streaks -> prize shop with partner deals. Food search and logging. Weekly summary. Pippo the pup is the mascot.

## Stack
Next.js 14 (app router, TypeScript, Tailwind) + FastAPI (`api/index.py`, deployed on Vercel via rewrite) + Supabase (Postgres, Auth, RLS). Fonts: Press Start 2P + VT323. Sprites are drawn in code (`lib/sprites.ts`), no image files. Prices in INR.

## Core rules (current behavior, do not change without a CONTRACT)
- bad_day: energy <= 2 or sleep <= 2 or soreness >= 4 -> "bad_day" workouts.
- Type from mood: stressed/calm -> calm, energized -> energetic, else quick.
- XP: workout_xp = min(50, max(20, 20 + minutes)); level n needs round(100 * n^1.4) XP; stage by level: 15/10/6/3 -> 4/3/2/1 else 0.
- Streak is forgiving: missed days spend rest tokens (max 3, +1 every 7th streak day); the streak pauses, never resets to 0.
- Badges: earn once (lifetime goal), keep active with a rolling 7-day goal; offers unlock only while the badge is active; one redemption per offer per week.
- Food: search local `foods` table + USDA FoodData Central + Open Food Facts; log with servings.
- Every user table has RLS `auth.uid() = user_id`.

## Features
(requirement-agent fills each: ID, description, acceptance criteria, status)

## Non-goals
- No medical advice or diagnosis. No body-shaming copy. No real payments. Offers stay demo data until a real partner is chosen.

## Known issues (found by reading the repo)
1. No tests and no lint script exist.
2. Game rules duplicated in `lib/game.ts` and `api/index.py` (drift risk).
3. `api/index.py` returns raw database error text in 502 responses (information leak).
4. `profiles` has no weight/height/age, so calorie targets need a migration first.
5. README mentions `.env.local.example`, which is not in the repo.
6. Root `0001_init.sql` is an identical stray copy of `supabase/migrations/0001_init.sql`.
7. `tsconfig.tsbuildinfo` and `api/__pycache__` are in the project folder.
