---
name: ask
description: "Asks the brain what is decided, what state a workstream is in or what was requested, without loading large files into the conversation. Use whenever you need a decision, business rule or recorded state from the brain."
argument-hint: "[question]"
context: fork
agent: skald:lookup
---

Context:
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

Question: $ARGUMENTS

If the question names no workstream, use the one in the context. Answer in your standard format (Answer, Status, Sources, Conflicts).
