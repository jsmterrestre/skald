---
name: build
description: "Implements a story in the current project and reviews it in a loop until it passes (at most 3 rounds), then offers to open the pull request. Use after the plan is approved."
disable-model-invocation: true
argument-hint: "[US-NNN]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

## Prepare
1. Check that `<workstream path>/specs/plans/$0.md` exists. If not, stop and ask for `/skald:plan $0`.
2. If there are uncommitted changes, stop and say so.
3. Update the base branch and create or switch to `<us-nnn>-<slug>`.

## Loop (at most 3 rounds)
1. Use the `skald:implementer` subagent with: "Workstream `<workstream path>`, story `$0`, templates `<Brain>/<templates>`." From the second round on, also pass the reviewer's JSON of gaps.
2. Use the `skald:reviewer` subagent with: "Workstream `<workstream path>`, story `$0`, decision index `<Brain>/<index>`, glossary `<Brain>/<glossary>`, templates `<Brain>/<templates>`, base `<base branch>`."
3. If the verdict is `pass`, leave the loop.

Subagents never talk to each other. You only pass artifacts along: story, plan, JSON of gaps.

## When done
- **Failed 3 times:** stop. Show the remaining gaps and what each round tried. Two similar attempts without progress point to a problem in the plan or the story, not in the code.
- **Passed:**
  1. Record the review: `node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" mark-reviewed --brain "${user_config.brain_dir}"`. A hook blocks `gh pr create` for commits the reviewer did not pass.
  2. Show the reviewer's JSON. If `security_review_recommended` is `true`, recommend a security review before merging.
  3. Draft the pull request: title `$0: <story title>`; body with the change summary, each acceptance criterion with its test, a link to the story in the brain, and anything "not verified".
  4. Show title and body and ask whether to open it. With the user's OK: `git push -u origin HEAD` and `gh pr create --title ... --body ...`.
  5. End with: "After the merge, run `/skald:close $0`."
