# Procedure: write stories

Work in `<workstreams>/<workstream>/specs/`. If the workstream does not exist, create `<workstreams>/<workstream>/` from the workstream template and fill "Repositories" with the project name.

1. Read the source: minutes, a request in the requests log, or the description you received.
2. Read the decision index and the decisions related to the topic.
3. Write one story per file in `stories/US-NNN-slug.md`, from the story template:
   - As / I want / so that.
   - Acceptance criteria as Given / When / Then. Each one must be provable by a test.
   - Source with a link and a verbatim quote, when there is one.
   - Decisions that apply (D-NNN).
4. Anything ambiguous goes to `specs/questions.md`, phrased as a question. Never fill a gap with a guess.
5. Anything explicitly left out goes to `specs/out-of-scope.md`.
6. Add one line to the workstream `history.md`.

A story that does not fit in a few days of work should be split.
