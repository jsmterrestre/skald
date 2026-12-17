# Brain

My second brain of work: requests, meetings, decisions, workstreams and how the people I work with ask, follow up and decide. Written so another model can pick up without the conversation.

## Source rules
- Every fact has a date and a source. Inferences are marked as inferences.
- An automatic summary is not a quote. Quotes are verbatim, in quotation marks, with source.
- A deadline nobody stated is "not set". Never estimate for someone else.
- A proposal is never written as a decision.

## Each fact lives in one place
| Kind of fact | Canonical place |
|---|---|
| What was said | `meetings/YYYY-MM-DD-slug.md` (raw transcript in `meetings/raw/`) |
| A decision | `decisions/D-NNN-slug.md` with a status, and one line in `decisions/_index.md` |
| A request made to me | `requests/log.md` (R-NNN) |
| The state of a workstream | `workstreams/<name>/README.md`, one "Current state" section |
| What happened in a workstream | `workstreams/<name>/history.md` (append only) |
| Stories and plans | `workstreams/<name>/specs/` |
| How someone asks, follows up and decides | `people/<name>.md` |
| What a term means | `glossary.md` (term, meaning, term to avoid, source) |
| Received material | `workstreams/<name>/files/YYYY-MM-DD-name/` (never edited) |

Everywhere else, cite the ID or link. Do not copy the content.

## Decisions
- One decision per file. `status`: `active`, `superseded` or `proposed`.
- Superseding = create the new one with `supersedes`, mark the old one `superseded` with `superseded_by`, swap the line in the index. The index lists active decisions only.

## State and history
- A workstream README has one "Current state" section, rewritten on every change. Never stack a new one: the old content goes to `history.md`.
- HOME shows only what matters now.

## Privacy
- People notes record how someone asks, follows up and decides. Not personality, health, private life or opinions about them.
- No credentials, tokens or passwords, ever.
- This folder is never published. Its git repository has no remote.

## Workflow
`/skald:meeting`, `/skald:intake`, `/skald:grill`, `/skald:decision`, `/skald:ask`, `/skald:weekly-review`. No agent commits here: I review with `git diff` and commit.
