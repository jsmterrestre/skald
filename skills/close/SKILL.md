---
name: close
description: "Closes a delivery: updates the project's docs and the workstream state in the brain. Use after the merge."
disable-model-invocation: true
argument-hint: "[US-NNN ...]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

## Steps
1. Use the `skald:closer` subagent with: "Workstream `<workstream path>`, stories `$ARGUMENTS`, decisions `<Brain>/<decisions>`, index `<Brain>/<index>`, templates `<Brain>/<templates>`, next free decision ID `<D from Next IDs>`."
2. Show its summary.
3. For each decision created as `proposed`, ask whether to confirm it (`/skald:decision confirm D-NNN`).
4. Show `git -C "<Brain>" diff --stat` and end with: "Review the brain with `git diff` and commit."
