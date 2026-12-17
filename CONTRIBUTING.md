# Contributing to Skald

Thanks for helping. Skald is small on purpose: every agent, skill and hook has to earn its place.

## Run it locally

```bash
git clone https://github.com/jsmterrestre/skald && cd skald
claude --plugin-dir .          # loads your working copy as a plugin
```

Point **Brain folder** at a copy of `example/brain` while you work. Never test with a real brain.

## Before every pull request

```bash
node --test                    # CLI and hooks
node scripts/lint-plugin.mjs   # frontmatter, references, hooks
claude plugin validate .       # if you have Claude Code installed
```

CI runs the first two.

## Ground rules

- **No real data.** Examples, tests and issues use fictional people and projects only.
- **Hooks over prompts.** If something must always happen, it belongs in `scripts/skald.mjs` and `hooks/hooks.json`, with a test.
- **Quote frontmatter values** that contain `: ` or start with `[`. Claude Code drops all of a skill's settings when its YAML does not parse; the linter catches this.
- **New agent?** Explain in the PR which of these it needs that an existing agent cannot have: its own context, its own tools, or independent judgment. Otherwise it is a skill.
- **Keep SKILL.md short.** Move long procedures to a file next to it and reference it with `${CLAUDE_SKILL_DIR}`.
- **Write in English.** The agents write the brain in the user's configured language; the plugin itself stays in English.

## Good first contributions

- Brain lint rules (stale workstreams, broken links between notes).
- More discipline skills (security, mobile, infrastructure) in the same shape as `data-engineering`.
- Adapters for transcript formats (Zoom, Teams, Google Meet exports).
- Translations of the docs.
- A recorded demo of the full loop on the example brain.
