# Procedure: process a meeting

Paths below use the default folder names; use the folder map from the task.

## Each fact lives in one place
| Kind of fact | Canonical place | Everywhere else |
|---|---|---|
| What was said | `meetings/YYYY-MM-DD-slug.md` | — |
| A decision | `decisions/D-NNN-slug.md` + one line in the decision index | the minutes cite only the ID |
| A request made to the owner | the requests log (R-NNN) | the minutes cite only the ID |
| The state of a workstream | `workstreams/<name>/README.md`, one "Current state" section | — |
| What happened in a workstream | `workstreams/<name>/history.md`, one line | — |
| How someone asks, follows up and decides | `people/<name>.md` | — |
| What a term means | the glossary | everyone uses the term |

## Steps
1. **Minutes:** create `meetings/YYYY-MM-DD-slug.md` from the minutes template, linking the raw transcript. Decisions and requests appear only as one line with their ID.
2. **Decisions:** for each decision:
   - Look in the index for an active decision on the same topic.
   - If this meeting replaces it: create the new D-NNN with `supersedes: D-XXX`, change the old one to `status: superseded` with `superseded_by: D-NNN`, and swap the line in the index.
   - If it is new: create the D-NNN and add its line to the index under the right topic.
   - Use the IDs from the next free one in the task, in sequence.
   - A suggestion, a "let's see" or an idea is not a decision: it goes to "To decide" in the workstream README.
   - A decision only reported by someone else: `status: proposed`, not in the index.
3. **Requests:** create or update entries in the requests log (source with date and quote, deadline or "not set", deliverable, status).
4. **Workstreams touched:** rewrite the README's "Current state" (one section only) and add one line to `history.md`. New workstream: create it from the workstream template.
5. **Glossary:** when a term is defined or corrected ("call it X, not Y"), add or update it.
6. **People:** update people notes only when there was a follow-up, praise or change of position.
7. **HOME:** update the "Now" section. Remove past or finished deadlines. Do not add a feed entry.

An automatic lint runs on every file you write. If it complains, fix it before you finish.
