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
| `/skald:intake` | Turns minutes or a request into user stories with Given/When/Then criteria | You approve the stories |
| `/skald:plan US-007` | Reads your code and writes a plan: what to reuse, steps, one test per criterion | You approve the plan |
| `/skald:build US-007` | Implementer ⇄ reviewer loop (max 3 rounds), then drafts and opens the PR | You OK the PR |
| `/skald:close US-007` | Updates the project docs and the workstream state | You review the `git diff` |
| `/skald:ask <question>` | Answers from the brain with `file:line` sources | — |
| `/skald:decision` | Creates, confirms or supersedes a decision | — |
| `/skald:weekly-review` | Past deadlines, stalled requests, proposed decisions, lint | You approve each change |

**Six agents**, each separate for a reason (own context, own tools, or independent judgment): `scribe`, `lookup`, `planner`, `implementer`, `reviewer`, `closer`.

**Hooks that enforce what prompts can only ask for:**
- code agents cannot read your people notes, meetings or requests, even when the whole brain is reachable;
- the implementer cannot finish while your project's check command fails;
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
