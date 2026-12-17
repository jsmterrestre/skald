---
name: doctor
description: "Checks that Skald is set up correctly: Node, brain folder and folder map, local git with no remote, templates, decision index, project connection, check command and GitHub CLI. Use when something does not work."
disable-model-invocation: true
---

```!
node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" doctor --brain "${user_config.brain_dir}" || true
```

Show the result as it is. For each line marked FAIL or WARN, say in one sentence how to fix it. If everything is OK, say so in one line.
