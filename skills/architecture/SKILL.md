---
name: architecture
description: "Architecture checklist for plans of stories that cross modules or repositories, change the data model or add an integration. Loaded by the planner."
user-invocable: false
---

Apply only when the story crosses modules or repositories, changes the data model or adds an integration. Otherwise, skip it.

1. **Reuse before creating:** is there a module, service or configuration that already solves part of this? Extending what exists comes first.
2. **Boundaries:** which module owns each piece of data? Does the change add a dependency between modules? In which direction?
3. **Contract:** if backend and frontend both change, write the contract (endpoint, payload, errors) in the plan before the steps.
4. **Data:** is a migration needed? Is it reversible? Is a backfill needed? What happens to existing data?
5. **Configuration over code:** thresholds, distances and business filters should be configurable when an active decision says so.
6. **Async:** if there are async processes, who orchestrates them? What happens if one step fails halfway?
7. **Rollout:** is a feature flag needed? How do you turn it off if it goes wrong?
8. **Observability:** how will you know in production that it works? Which metric or log proves it?

Write down the answers that matter, not the whole checklist.
