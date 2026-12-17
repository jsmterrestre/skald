# Adopting an existing notes folder

Nothing here deletes history. The new format applies from now on; old notes stay as they are.

## 1. Protect it

- Move logs, process files and command output out of the folder. They are noise for agents and can be huge.
- Put the folder under git, **local only**:
  ```bash
  git init && git add -A && git commit -m "brain: before Skald"
  ```
  Check the size before the first commit. Never add a remote.
- If the same file exists in two places (for example a requests log copied into another tool's memory), pick one as the source of truth and point everything at it.

## 2. Map your folder names

```
/skald:init --adopt --map workstreams=projects,requests_file=todo/requests.md,raw=meetings/transcripts,request_prefix=P
```

`--adopt` adds `_templates/` and `.skald.json` and creates nothing else. Keys: `decisions`, `index_file`, `meetings`, `raw`, `requests_file`, `workstreams`, `people`, `templates`, `home`, `request_prefix`.

Add `glossary` to the map if you already keep one (`glossary=vocabulary.md`). Then compare your `CLAUDE.md` with `_templates/brain-CLAUDE.md` and merge the sections "Each fact lives in one place", "Decisions" and "State and history".

## 3. Decisions with status, for active topics only

Create the index from `_templates/_index.md`. For each topic you still work on, ask Claude Code in the brain:

> For topic `<topic>`, read the decision notes, the workstream rules and its history. Build the timeline of decisions and create one `D-NNN` per decision: the latest `active`, the earlier ones `superseded` with `supersedes` / `superseded_by`. Update the index. Do not edit or delete the old notes. Show me the timeline before creating files.

From then on, `/skald:meeting` writes decisions in the new format.

## 4. One state per workstream

Run `/skald:weekly-review`. The lint lists READMEs with more than one state section or over the size limit. For each one:

> Rewrite `<workstream>/README.md` in the format of `_templates/workstream-README.md`, with one consolidated "Current state". Move the old state sections, unchanged, to the end of `history.md` under a dated heading. Lose no fact: if two sections contradict each other, show me so I decide.

If a rules file mixes current rules and discussion, turn each current rule into a decision and keep the discussion in its own file.

## 5. Connect your projects

```
/skald:connect --full --check "npm test"            # your projects
/skald:connect --restricted --workstream checkout   # company repositories
```

Run one small story end to end and note: time spent, how often the reviewer failed it and why, what you fixed by hand. Tune the agent that missed most.
