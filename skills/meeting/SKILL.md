---
name: meeting
description: "Records a meeting in the brain from a pasted transcript or a file: minutes, decisions with status, requests, workstreams and people, each fact in one place. Use when the user pastes or points to a meeting transcript."
disable-model-invocation: true
argument-hint: "[transcript file, or paste the transcript after the command]"
---

## Context
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/skald.mjs" context --brain "${user_config.brain_dir}" || true`

## Steps
1. If the context shows `mode restricted`, stop and say: "This project is connected in restricted mode. Run /skald:meeting with Claude Code open in the brain folder, or reconnect with --full."
2. **Save the raw transcript.** If `$ARGUMENTS` is the path of an existing file, use it. Otherwise the transcript is the text the user pasted (in the arguments or the message). Write it unchanged to `<raw>/<Today>-<short-slug>.txt` inside the brain. If there is no transcript, ask for it and stop.
3. **Process it.** Use the `skald:scribe` subagent with this task:
   > Process the meeting in `<raw file path>`. Brain: `<Brain>`. Folder map: `<Paths line from the context>`. Next free IDs: `<Next IDs line>`. Follow `${CLAUDE_SKILL_DIR}/procedure.md`. Return your standard summary.
4. **Show** the scribe's summary and the output of `git -C "<Brain>" diff --stat`.
5. End with: "Review with `git -C <Brain> diff` and commit. If you go back to coding now, run `/clear` first so the transcript leaves the context."
