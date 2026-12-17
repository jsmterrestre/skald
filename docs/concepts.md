# Concepts

## The brain

A local Markdown folder. Default layout (every name can be remapped in `.skald.json`):

```
brain/
├── CLAUDE.md                  source rules for every agent that writes here
├── HOME.md                    only what matters now
├── decisions/
│   ├── _index.md              active decisions, by topic — what agents read
│   └── D-NNN-slug.md          one decision per file, with status
├── meetings/
│   ├── raw/                   transcripts, never edited
│   └── YYYY-MM-DD-slug.md     minutes
├── requests/log.md            requests made to you (R-NNN)
├── workstreams/<name>/
│   ├── README.md              one "Current state" section
│   ├── history.md             append only
│   ├── dod.md                 optional Definition of Done override
│   └── specs/                 stories/, plans/, approach.md, questions.md, out-of-scope.md
├── glossary.md                terms and the words to avoid
├── people/                    how people ask, follow up and decide
└── _templates/
```

**One fact, one place.** A decision lives in its decision file; the minutes cite its ID. A workstream's state lives in its README; history lives in `history.md`. Copies drift, and agents cannot tell which copy is current.

## Decisions with status

```yaml
id: D-002
status: active        # active | superseded | proposed
supersedes: D-001
superseded_by:
```

Superseding a decision is three edits: create the new one, mark the old one `superseded` with a pointer, swap the line in the index. The lint hook rejects any file where those three disagree.

## The approach ladder

The `advisor` reads each new story and stops at the first rung that is enough:

1. Plain code, rules or SQL
2. A prompt to an existing model
3. Examples in the prompt, or retrieval over documents
4. Fine-tuning
5. Training a custom model

Every skipped rung needs a reason. Rungs 2 to 5 need an evaluation (metric, baseline, labeled examples) before building. The approach lists the disciplines involved; the planner applies their checklists and the reviewer fails what they require.

| Discipline | The reviewer fails the story when |
|---|---|
| `architecture` | the contract between backend and frontend, or the rollback, is missing |
| `data-engineering` | the job is not idempotent, a schema change breaks readers, or there are no data tests |
| `ml-engineering` | there is no evaluation set, it leaks into training or prompts, or results cannot be reproduced |
| `analysis` | numbers cannot be rerun, or observation and conclusion are mixed |
| `ui-patterns` | a second way to do something the platform already does, or a term the glossary says to avoid |

## Practices and where they live

| Practice | Implementation |
|---|---|
| Prefer a fixed workflow to an autonomous agent when the task is well defined | Each step is a command; subagents never talk to each other, the main session passes artifacts (story, plan, JSON of gaps) |
| Enforce with hooks what must always happen | `guard` (sensitive folders, secrets, PR gate), `lint` and `check-hook` in `hooks/hooks.json`; tool limits in each agent's `tools` / `disallowedTools` |
| Start with the simplest solution | The advisor's ladder; fine-tuning needs a reason and labeled data |
| Give Claude a check that returns pass/fail | `--check` in `/skald:connect`, run when the implementer tries to finish |
| The reviewer did not watch the code being written | `reviewer` starts with a clean context, has no Edit/Write, and is told to ignore style |
| Small, high-signal context | Agents read the decision index, not the brain; long procedures live next to the skill and are read only by the agent that runs them; agents return short summaries; `omitClaudeMd` on agents that do not need project instructions |
| Side-effecting skills run only when you type them | `disable-model-invocation: true` on every skill that writes |
| Fragile steps are scripts, not prose | IDs and project context come from `scripts/skald.mjs` through dynamic context injection |
| Humans at the gates where mistakes are expensive | After stories, after the plan, before the PR, before every commit to the brain |
