---
name: plan
description: "Writes the implementation plan for an approved story from the current project's code and saves it in the brain's workstream. Stops at a human gate for approval."
disable-model-invocation: true
argument-hint: "[US-NNN]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

## Steps
1. If the project is not connected or the workstream does not exist, say what is missing (/skald:connect or /skald:intake) and stop. If `specs/approach.md` has no section for `$0`, run `/skald:approach $0` first.
2. Use the `skald:planner` subagent with: "Workstream `<workstream path>`, story `$0`, decision index `<Brain>/<index>`, glossary `<Brain>/<glossary>`, templates `<Brain>/<templates>`."
3. Show its summary. If there are blocking questions, show them and stop.
4. End with: "Review the plan (you can annotate the file and run /skald:plan again). When you approve, run `/skald:build $0`."

Do not start implementing: this is a human gate.
