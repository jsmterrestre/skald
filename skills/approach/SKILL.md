---
name: approach
description: "Asks the advisor which technical approach a story needs (plain code, prompting, retrieval, fine-tuning, custom model) and which disciplines are involved, before planning. Use when a story's approach is unclear or changed."
disable-model-invocation: true
argument-hint: "[US-NNN ...]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

1. If the workstream does not exist, say so and stop.
2. Use the `skald:advisor` subagent with: "Workstream `<workstream path>`, stories `$ARGUMENTS` (all stories without an approach if empty), decision index `<Brain>/<index>`, glossary `<Brain>/<glossary>`."
3. Show its summary and its questions.
4. End with: "Review `specs/approach.md`. When the approach is right, run `/skald:plan US-NNN`."
