---
name: dod
description: "Drafts the workstream's Definition of Done from what the current project really runs: test, lint, type and build commands, CI checks and conventions. Run once per workstream, in the project."
disable-model-invocation: true
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

1. Read the project's package or build files (package.json scripts, Makefile, pyproject, etc.), the CI configuration, the project CLAUDE.md and the folder structure.
2. Draft `<workstream path>/dod.md` from the default in `<Brain>/<templates>/dod.md`, in three groups: provable by command, provable from the diff, provable by evidence.
3. Use only commands that exist in this project. At most 10 items. Each item must be provable by the reviewer.
4. If the workstream's approach (`specs/approach.md`) lists ml-engineering, data-engineering or analysis, add the items those disciplines require (evaluation set and baseline; idempotency and data tests; reproducible queries).
5. Show the draft and save it only after the user approves. Suggest the check command for `/skald:connect --check` if it is not set.
