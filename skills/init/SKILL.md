---
name: init
description: "Creates a new brain, or adopts an existing notes folder and maps its folder names, then adds the templates. Run once."
disable-model-invocation: true
argument-hint: "[--adopt] [--map workstreams=topics,requests_file=requests/log.md,...]"
---

Run:

```!
node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" init --brain "${user_config.brain_dir}" $ARGUMENTS
```

Show the result. Then:
- If the brain is new, explain the folders in one short list and suggest trying `/skald:meeting` with a real transcript.
- If it was adopted (`--adopt`), say that nothing existing was changed, and that the folder map is in `.skald.json` at the brain root. Suggest reading `docs/adopting.md` in the plugin for migrating decisions and workstream READMEs gradually.
- Remind the user: the brain stays local. Never add a remote to its git repository.

The keys accepted by `--map` are: decisions, index_file, meetings, raw, requests_file, workstreams, people, templates, home, request_prefix.
