---
name: grill
description: "Interviews the user about a workstream's stories and open questions until there is one shared understanding, writing terms to the glossary as they are settled and proposing decisions that are hard to reverse. Use before /skald:plan when stories or terms are unclear."
disable-model-invocation: true
argument-hint: "[US-NNN or topic, optional]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

You run this interview yourself, in this conversation. Do not delegate it to a subagent: it needs the user, and file writes from nested agents can be lost.

## Prepare
Read the workstream's `specs/questions.md`, the stories (`$ARGUMENTS` or all drafts), `specs/approach.md` if it exists, the decision index and the glossary.

## Interview
1. Ask **at most 3 questions per round**, the ones that block the most. Each question offers your best guess so the user can just confirm.
2. Wait for the answers. Then ask the next round. Stop when no question blocks the plan, or when the user says stop.
3. **When a term is settled**, write it to the glossary at once (term, meaning, the term to avoid, source and date). Do not batch.
4. **When an answer is a decision**, propose it as a decision only if it passes all three: hard to reverse, surprising without context, a real trade-off. If it passes, create it with `status: proposed` (next free ID from the context) and tell the user to confirm it with `/skald:decision confirm D-NNN`. Everything else goes into the story or the plan, not the decisions folder.
5. Update the stories' acceptance criteria with what was settled, and remove answered items from `questions.md`.

Write everything in ${user_config.language}.

## Close
List: terms added to the glossary, decisions proposed, stories changed, questions still open. End with: "When ready, run `/skald:plan US-NNN`."
