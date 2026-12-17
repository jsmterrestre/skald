---
name: connect
description: "Connects the current repository to the brain: access mode, workstream and the check command that proves the code is good. Run once per project."
disable-model-invocation: true
argument-hint: "--full|--restricted [--workstream name] [--check \"npm test && npm run lint\"]"
---

If `$ARGUMENTS` has neither `--full` nor `--restricted`, explain the two modes and ask which one:
- `--full`: for your own projects. Everything runs from inside the project, including /skald:meeting and /skald:intake. Code agents are kept out of people, meetings and requests by a hook.
- `--restricted`: for shared or company repositories. The whole session is denied people, meetings and requests; /skald:meeting and /skald:intake run with Claude Code open in the brain.

If `--check` is missing, look at the project (package.json scripts, Makefile, CI config) and suggest a check command before running.

Then run, from the repository root:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" connect --brain "${user_config.brain_dir}" $ARGUMENTS
```

Show the result and remind the user to restart Claude Code so the new permissions load.
