# Pippo agent team

You instruct the **orchestrator**. It routes, runs the chain, loops test -> report -> fix -> retest, and reports back.
Shared files: `.agents/requirements.md` (source of truth), `.agents/PROTOCOL.md` (rules + who owns what), `.agents/board.md` (messages).

```
            .agents/requirements.md  (Source of Truth)
                          |
                    orchestrator  (Manager)
                 /                      \
        router (pick agents)      chain (run steps in order)
   ______/______________________________________\_____________________
   |            |             |            |              |
Core Dev        QA        Bug Mgmt   Backend & Infra   Pippo Specialist Teams
requirement   tester      bug-finder  database          Nutrition: nutrition, calorie-calculator, meal-analysis
devloper      test-       bug-fixer   api-integration   Workout:   workout, progress, exercise-advisor
review        coverage                security          Rewards:   rewards-points, badge, streak
              retest-                 auth              UI/UX:     dashboard, analytics, accessibility
              regression                                AI Workflow: workflow-specialist, performance, innovation
   |_______________________________________________________________|
   Monitoring & Support: logging, monitoring, error-handler, reporting, user-support, feedback
   Continuous feedback: test -> report -> fix -> retest
```

## Roster (35 agents)
| Team | Agents |
|---|---|
| Control | orchestrator (primary), router |
| Core Development | requirement-agent, devloper (lead), review |
| QA | tester, test-coverage-agent, retest-regression-agent |
| Bug Management | bug-finder-agent, bug-fixer-agent |
| Backend & Infrastructure | database-agent, api-integration-agent, security-agent, auth-agent |
| Nutrition | nutrition-agent, calorie-calculator-agent, meal-analysis-agent |
| Workout | workout-agent, progress-agent, exercise-advisor-agent |
| Rewards | rewards-points-agent, badge-agent, streak-agent |
| UI/UX | dashboard-agent, analytics-agent, accessibility-agent |
| AI Workflow | workflow-specialist-agent, performance-agent, innovation-agent |
| Monitoring & Support | logging-agent, monitoring-agent, error-handler-agent, reporting-agent, user-support-agent, feedback |

## Use
1. `bash agents/install.sh` (copies prompts to `.opencode/agent/<name>.md` for OpenCode).
2. Pick the `orchestrator` agent and tell it what you want, e.g. "add a water-intake tracker" or "the streak looks wrong on Mondays".
3. Read the 10-line summary it gives you. Details are in `.agents/reports/`.

Permissions: agents may run build, typecheck, tests and read-only git without asking. `git push`, `rm -rf`, hard resets are denied. Everything else asks you first.
