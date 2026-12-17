---
name: data-engineering
description: "Checklist for stories that touch pipelines, ETL, tables, schemas, SQL or batch jobs. Loaded by the advisor, planner and reviewer."
user-invocable: false
---

Apply when the story changes how data is produced, moved, stored or queried.

1. **Idempotent.** Running the job twice gives the same result: no duplicates, no double counting.
2. **Schema changes do not break readers.** Expand, migrate, then contract. List who reads the table or topic.
3. **Backfill.** Does existing data need reprocessing? How, how long, and how do you undo it?
4. **Data quality tests.** Uniqueness, nulls, ranges and row counts on what the job produces, run on every execution.
5. **Read before write in production.** Queries that only read and jobs that write are separate, named so, and the writing ones need explicit approval to run.
6. **Cost.** Estimate the cost and time of the query or job at full volume, not on a sample.
7. **Lineage.** Write where the data comes from and where it goes, in the plan.
8. **Time.** Time zones, late-arriving data and the cut-off of each run are stated.

In a plan, write the answers that matter. In a review, fail the story if 1, 2 or 4 is missing.
