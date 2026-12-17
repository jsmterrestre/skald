---
name: intake
description: "Writes user stories with acceptance criteria in the project's workstream from minutes, a request (R-NNN) or a description. Stops at a human gate for approval."
disable-model-invocation: true
argument-hint: "[minutes, R-NNN or description] [workstream, optional]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

## Steps
1. If the context shows `mode restricted`, stop and say to run /skald:intake with Claude Code open in the brain folder.
2. The workstream is the one in the context. If `$1` is given, it wins. If there is none, ask which one and stop.
3. Use the `skald:scribe` subagent with this task:
   > Write stories in workstream `<workstream>` from: `$0`. Brain: `<Brain>`. Folder map: `<Paths line>`. Next story ID: `<US from Next IDs>`. Follow `${CLAUDE_SKILL_DIR}/procedure.md`. In your summary, include how many stories, how many open questions and the 3 points most at risk of misreading.
4. Show the summary and end with: "Review the stories and the open questions. When you approve, run `/skald:plan US-NNN`."

Do not call any other agent after this: it is a human gate.
