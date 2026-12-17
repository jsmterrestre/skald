# Skald

**The keeper of what was decided.** A Claude Code plugin that takes you from a meeting transcript to a pull request, through a second brain your agents can trust.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/flow-dark.svg">
  <img alt="Skald flow: a meeting transcript becomes decisions in your brain, then stories, a plan, code checked by an independent reviewer, a pull request, and the workstream state goes back to the brain." src="docs/assets/flow-light.svg" width="100%">
</picture>

In Norse courts, the *skald* listened, recorded what was decided and told it again to whoever needed it. That is the job here: your agents never guess what was agreed, because they read it from a brain that knows what is **still valid**.

## How it fits together

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/architecture-dark.svg">
  <img alt="Skald architecture: the public plugin loads agents, skills and hooks into a Claude Code session opened in your project. The session reads and writes your private brain and builds in your project. The guard hook keeps code agents out of meetings, requests and people." src="docs/assets/architecture-light.svg" width="100%">
</picture>

## Why another second brain?

Most memory tools for coding agents store everything that happened. That is the problem: an agent reading ten meeting notes finds three versions of the same rule and picks the wrong one.

Skald stores **decisions with a status**. Every decision is `active`, `superseded` or `proposed`, and an index lists only the active ones. Your agents read the index, not your whole history, and the reviewer checks the code against it.

| | Typical memory plugin | Skald |
|---|---|---|
| What it keeps | Everything from past sessions | What was decided, and whether it still holds |
| What agents read | Search results across history | One index of active decisions + the workstream state |
| What happens next | Nothing: memory is an input | Stories → plan → code → review → PR |
| Who checks the work | The agent that wrote it | A reviewer that never saw it being written |

## What you get

**Commands** (all namespaced as `/skald:*`):

| Command | What it does | Gate |
|---|---|---|
| `/skald:meeting` | Paste a transcript; it saves the raw file and writes minutes, decisions, requests and workstream updates | You review the `git diff` |
| `/skald:intake` | Turns minutes or a request into user stories with Given/When/Then criteria, then the advisor recommends the approach | You approve stories + approach |
| `/skald:grill` | Interviews you until stories and terms are clear; writes the glossary as terms settle | — |
| `/skald:plan US-007` | Reads your code and writes a plan: what to reuse, steps, one test per criterion | You approve the plan |
| `/skald:build US-007` | Implementer ⇄ reviewer loop (max 3 rounds), then drafts and opens the PR | You OK the PR |
| `/skald:close US-007` | Updates the project docs and the workstream state | You review the `git diff` |
| `/skald:ask <question>` | Answers from the brain with `file:line` sources | — |
| `/skald:approach US-007` | Asks the advisor again: plain code, prompt, retrieval, fine-tuning or a custom model? | You approve |
| `/skald:decision` | Creates, confirms or supersedes a decision | — |
| `/skald:dod` | Drafts the workstream's Definition of Done from what your project really runs | You approve |
| `/skald:doctor` | Checks the setup: Node, brain, folder map, local-only git, project connection, GitHub CLI | — |
| `/skald:weekly-review` | Past deadlines, stalled requests, proposed decisions, lint | You approve each change |

**Seven agents**, each separate for a reason (own context, own tools, or independent judgment): `scribe`, `lookup`, `advisor`, `planner`, `implementer`, `reviewer`, `closer`.

**An advisor that speaks before anyone plans code.** After the stories come out of a meeting, the `advisor` says what kind of problem each one is and the cheapest approach that can work, climbing a ladder and justifying every step up: plain code → prompt → examples or retrieval → fine-tuning → custom model. Fine-tuning is only on the table when it can say why prompting is not enough and where the labeled data comes from. The disciplines it names (`architecture`, `data-engineering`, `ml-engineering`, `analysis`, `ui-patterns`) are loaded by the planner and enforced by the reviewer.

**A glossary agents obey.** When a term is settled ("call it *adherence*, not *fit*"), it goes to `glossary.md`; the planner uses it, the reviewer fails screens that use the term to avoid.

**Hooks that enforce what prompts can only ask for:**
- code agents cannot read your people notes, meetings or requests, even when the whole brain is reachable;
- the implementer cannot finish while your project's check command fails;
- `gh pr create` is blocked for any commit the reviewer did not pass;
- nobody (agent or main session) can write something that looks like a real API key, token or password into a file;
- every write to the brain is linted: one "Current state" per workstream, decisions with status and source, an index that matches the files.

## Quick start

Requires Claude Code and Node.js 18+.

```bash
# in Claude Code
/plugin marketplace add jsmterrestre/skald
/plugin install skald@skald
```

When asked, set **Brain folder** (any Markdown folder; an Obsidian vault works) and **Language for notes**. Then:

```
/skald:init                                   # creates the brain and its templates
cd ~/code/my-app && claude
/skald:connect --full --check "npm test && npm run lint"
/skald:meeting  <paste a transcript>
/skald:intake "today's meeting"
/skald:plan US-001
/skald:build US-001
```

**Try it without your own data:** copy `example/brain` somewhere, point **Brain folder** at it, run `/skald:init --adopt`, and ask `/skald:ask what changed about pickup slots?`.

## Your brain stays yours

- The brain is a local folder with a local git repository. **Never add a remote to it**: it holds other people's words.
- `/skald:connect` writes `.claude/settings.local.json` and `.claude/skald.json` in your project and lists both in `.git/info/exclude`. Nothing is committed to the project.
- Two modes per project:

| Mode | For | Sensitive folders |
|---|---|---|
| `--full` | Your own projects | Reachable by the session and the scribe; code agents are blocked by a hook |
| `--restricted` | Shared or company repositories | Denied for the whole session; run `/skald:meeting` from the brain folder |

Everything the agents read goes to the model you use. If your company has rules about that, they apply here too (Claude Code also runs on Amazon Bedrock, Google Cloud and Microsoft Foundry).

## Already have a notes folder?

`/skald:init --adopt --map workstreams=projects,requests_file=todo/requests.md` maps your folder names without touching your files. See [docs/adopting.md](docs/adopting.md) for moving decisions and workstream READMEs over gradually.

## How it is built

The design follows Anthropic's guidance on [building effective agents](https://www.anthropic.com/engineering/building-effective-agents), [context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) and [Claude Code best practices](https://code.claude.com/docs/en/best-practices). [docs/concepts.md](docs/concepts.md) maps each practice to the file that implements it.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md): `node --test` and `node scripts/lint-plugin.mjs` must pass.

## License

[MIT](LICENSE)
