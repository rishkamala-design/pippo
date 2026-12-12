#!/usr/bin/env bash
# Copies every agent prompt into OpenCode's agent folder as <name>.md
# Run from the project root:  bash agents/install.sh
set -e
mkdir -p .opencode/agent
for f in agents/*; do
  n=$(basename "$f")
  case "$n" in AGENTS.md|board.md|requirements.md|README.md|install.sh) continue;; esac
  cp "$f" ".opencode/agent/$n.md"
done
mkdir -p .agents/reports
[ -f .agents/board.md ] || echo "# Agent Board (append only)" > .agents/board.md
echo "Installed $(ls .opencode/agent | wc -l) agents. Start with the 'orchestrator' agent."
