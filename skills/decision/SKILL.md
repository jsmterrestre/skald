---
name: decision
description: "Creates, confirms or supersedes a decision in the brain and keeps the index of active decisions correct."
disable-model-invocation: true
argument-hint: "[new \"<text>\" | confirm D-NNN | supersede D-NNN \"<text>\"]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

Request: $ARGUMENTS

Work in the brain's decisions folder, using the decision template. Write in ${user_config.language}. For a new decision, use the next free decision ID from the context.

- **new:** first look in the index for an active decision on the same topic. If there is one, ask whether this supersedes it. Otherwise create it with `status: active` and add its line to the index.
- **confirm D-NNN:** change `proposed` to `active` and add it to the index.
- **supersede D-NNN:** create the new one with `supersedes: D-NNN`. In the old one, set `status: superseded` and `superseded_by`. Swap the line in the index.

Every decision has a `source` with a link. The index lists active decisions only. End by showing the part of the index that changed.
