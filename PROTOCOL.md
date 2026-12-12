# Pippo Agent Protocol (every agent reads this first)

## Files
- `.agents/requirements.md`  Source of truth. If code and requirements disagree, requirements win (or get updated by requirement-agent first).
- `.agents/board.md`         Shared message board. Append only.
- `.agents/reports/`         Run reports (reporting-agent).

## Board entry format
```
### [ROUND n] [FROM -> TO] [TYPE]
Message: <specific, actionable, cite files/functions/exact error output>
Files: <paths>
Status: OPEN | RESOLVED
```
TYPE: PLAN, CONTRACT, QUESTION, CHANGE_REQUEST, FINDING, TEST_RESULT, DECISION, APPROVAL, REPORT, ALERT.
Severity on FINDING/ALERT: BLOCKER (broken or unsafe), MAJOR (wrong behavior, must fix), MINOR (polish).
Only BLOCKER and MAJOR must be fixed before done.

## Ownership (edit only your own files; otherwise post CHANGE_REQUEST to the owner)
| Area | Files / code | Owner |
|---|---|---|
| Requirements | .agents/requirements.md | requirement-agent |
| Schema, RLS, seeds | supabase/migrations/* | database-agent |
| API structure, shared helpers, external APIs, client fetch | api/index.py (Ctx, routers), lib/api.ts, vercel.json, requirements.txt | api-integration-agent |
| Auth + session | auth() in api/index.py, lib/supabase.ts, components/Login.tsx, TopBar.tsx, Landing.tsx | auth-agent |
| Food search + logging | /api/food*, app/food/page.tsx, FoodPup.tsx | nutrition-agent |
| Calorie / macro math | calorie functions (backend source of truth) | calorie-calculator-agent |
| Daily food analysis | analysis of food_logs, Pippo food tips | meal-analysis-agent |
| Check-in + workouts | /api/check-in, /api/recommend, /api/workouts/*/complete, app/check-in, app/workout, recommended_type, bad_day, workout_difficulty | workout-agent |
| Progress data | history, trends, PRs, goals (read-only on XP rules) | progress-agent |
| Exercise content + safety | exercise names, swaps, pain-area rules | exercise-advisor-agent |
| XP, levels, Pippo stage | xp_for_level, workout_xp, stage_from_level, level_from_xp, add_xp, lib/game.ts mirror | rewards-points-agent |
| Badges + prize shop | BADGES, OFFERS, reward_stats, build_rewards, /rewards, /redeem, app/rewards | badge-agent |
| Streaks + rest tokens | touch_streak, streaks table logic | streak-agent |
| Pages + pixel UI | app/page.tsx, app/layout.tsx, components/*, globals.css, tailwind.config.js, lib/sprites.ts, lib/pixel.ts, lib/store.tsx | dashboard-agent |
| Weekly summary | app/summary/page.tsx, /api/weekly | analytics-agent |
| Accessibility fixes | a11y-only edits to UI files | accessibility-agent |
| Tests | tests/** | tester, test-coverage-agent, retest-regression-agent |
| Agent system | agents/*, .agents/PROTOCOL.md | workflow-specialist-agent |
| Logging / health / errors | logging, /api/health, global error handling + app/error.tsx | logging-agent, monitoring-agent, error-handler-agent |
| Reports / help content | .agents/reports/*, help text, README accuracy | reporting-agent, user-support-agent |
Exception: bug-fixer-agent may edit any file for one assigned BUG, with a minimal diff and a board notice to the owner.

## Hard rules
1. Inspect before editing. Smallest complete change. Follow existing patterns and pinned versions.
2. `api/index.py` is one shared file: agents editing it run one at a time, never in parallel. Edit inside your own section only.
3. Game rules live in BOTH `api/index.py` and `lib/game.ts`. Any change updates both plus a test in the same round.
4. Applied migrations (0001 to 0003) are never edited. New schema = new numbered migration, idempotent, with RLS (`auth.uid() = user_id`) on every user table.
5. Never read out, print, log or commit secrets (`.env.local`, keys, tokens). Never use a Supabase service-role key.
6. New dependency, paid service, or schema-destructive change needs a DECISION on the board first (and human approval for paid or destructive).
7. Never claim a check passed unless you ran it and saw it pass. Paste the command and the real result.
8. No `git push`, no force operations, no deleting files outside your scope.
9. Pippo's tone: forgiving and gentle. Bad days get gentle workouts, streaks pause instead of resetting, no shaming copy about food or body.
10. Max 3 fix rounds per issue. Then stop and report the blocker honestly.

## Commands (use the real ones)
- Build: `npm run build`    Typecheck: `npx tsc --noEmit`
- Backend run: `python -m uvicorn api.index:app --port 8000`
- Tests: `python -m pytest tests -q` (create `tests/` if missing; mock Supabase, USDA and Open Food Facts, never call them for real)
- No lint script exists yet. Adding one is a DECISION.

## Escalate to the human only for
Destructive DB changes, new paid services, product decisions that change user-visible behavior and are not in requirements, or 3 failed rounds.

## Definition of done
Acceptance criteria met with evidence; tests for new behavior pass; build + typecheck pass; no open BLOCKER/MAJOR; feedback-agent APPROVAL; docs/migrations/types updated; no unrelated files changed.
