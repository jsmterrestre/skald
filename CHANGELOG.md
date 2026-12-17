# Changelog

## 0.2.0

- **advisor** agent and `/skald:approach`: recommends the approach per story (code, prompt, retrieval, fine-tuning, custom model) and the disciplines involved. Runs at the end of `/skald:intake`.
- Discipline skills: `data-engineering`, `ml-engineering`, `analysis`, loaded by advisor, planner and reviewer.
- `/skald:grill`: interview until stories and terms are clear; writes `glossary.md` as terms settle; proposes decisions only when hard to reverse, surprising and a real trade-off. Inspired by Matt Pocock's grill-with-docs.
- Glossary as a canonical place in the brain; reviewer checks vocabulary.
- `/skald:dod`: drafts a workstream Definition of Done from the project's real commands.
- `/skald:doctor`: setup diagnostics.
- Guard hook: blocks real-looking secrets in any write; blocks `gh pr create` for commits the reviewer did not pass (`mark-reviewed --manual` to override).
- CI: Windows line endings; matrix no longer fails fast.

## 0.1.0

First public version: brain with decisions by status, six agents, twelve skills, guard / lint / check hooks, example brain, tests.
