---
name: ml-engineering
description: "Checklist for stories that involve a model: prompting, retrieval, fine-tuning, training, features or evaluation. Loaded by the advisor, planner and reviewer."
user-invocable: false
---

Apply when the approach is on rung 2 or above (prompt, retrieval, fine-tuning, custom model).

1. **Evaluation first.** Name the metric, the baseline it must beat and the evaluation set (size, source, who labeled it). No evaluation, no build.
2. **Keep the evaluation set apart.** It is never used for prompt examples, retrieval or training. Check for leakage: the same customer, document or time period on both sides.
3. **Reproducible.** Pin the model version, the prompt version, the data snapshot and seeds. A result that cannot be rerun is not a result.
4. **Cheapest first.** Before fine-tuning: did a better prompt or retrieval reach the metric? Record what was tried and the numbers.
5. **Fine-tuning needs data.** Enough labeled examples for training and a separate set for evaluation, with consent to use them. If not, stop and say so.
6. **Cost and latency.** Estimate cost per call or per batch and latency at expected volume. Compare with the current solution.
7. **Versions.** A new model or prompt version gets a new identifier; old outputs keep theirs. Decide whether old records are reprocessed, and write it down.
8. **Monitoring.** How will you notice in production that quality dropped? Name the signal and who looks at it.

In a plan, write the answers that matter. In a review, fail the story if 1, 2 or 3 is missing.
