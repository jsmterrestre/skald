---
name: weekly-review
description: "Weekly cleanup of the brain: past deadlines, stalled requests, proposed decisions, index consistency and README size. Applies only what the user approves."
disable-model-invocation: true
---

## Lint
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" lint --all --brain "${user_config.brain_dir}" || true`

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

Work in the brain. Delete nothing without asking.

1. Show the lint result.
2. **HOME:** list past or finished deadlines in "Now" and propose removing them.
3. **Requests:** list the ones "open" or "in progress" with no update for more than 14 days and ask for the status of each.
4. **Proposed decisions:** list the D-NNN with `status: proposed` and ask: confirm, drop or keep.
5. **Workstreams:** list the ones with no update for more than 14 days and ask whether to archive them.
6. **Git:** show `git -C "<Brain>" status --short` and the date of the last commit.

Show a summary table and apply only what is approved.
