# Definition of Done

Default for every workstream. A workstream can have its own `dod.md`, which takes precedence.
Write each item so the reviewer can prove it: by running a command, by reading the diff, or by asking for evidence.

## Provable by command
- [ ] The test suite passes, with one test per acceptance criterion
- [ ] Linter and type checker pass
- [ ] The build passes

## Provable from the diff
- [ ] No secrets, keys or passwords in the code
- [ ] No business rule outside the plan came in with reused code
- [ ] Screens reuse existing components; no second way to do something the platform already does

## Provable by evidence
- [ ] If it touches a screen: a screenshot next to the reference named in the plan
- [ ] Affected docs updated
- [ ] Workstream state updated in the brain
