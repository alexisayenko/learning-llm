# Milestones

Planned milestones (the build order) and dated project events —
launches, releases, public posts, evidence artifacts. Events are
newest first.

Starts as this flat file. Extracts to `milestones/` (with
`history.md` index + dated deep-dive files + evidence) when
events accumulate enough to warrant their own pages — see
[`README.md#section-file-folder`](README.md#section-file-folder).

## Planned

The agreed build order: ten steps in four milestones. Each step
produces something that runs and depends on the earlier ones. A
milestone moves to [Events](#events) with its date when its last
task is done. Roll-up of all ten tasks:
[`tasks/C1.md`](tasks/C1.md).

### M1 — Text and statistics

A language model with no learning: text in, counted, text out.

1. [task-0001](tasks/task-0001.md) — corpus and character-level
   tokenizer (vocabulary, encode / decode).
2. [task-0002](tasks/task-0002.md) — count-based bigram model;
   sampling, temperature, stochastic vs deterministic generation.
3. [task-0011](tasks/task-0011.md) — n-gram model with a
   train / validation split: sparsity, smoothing, overfitting
   (added to the original ten steps).

### M2 — Learning machinery

Everything needed to train a model by gradient descent.

1. [task-0012](tasks/task-0012.md) — fit a line and a sine wave
   with a search loop: mean squared error, grid search, hill
   climbing (added to the original ten steps).
2. [task-0003](tasks/task-0003.md) — tensor type and its math
   (add, matmul, transpose, broadcasting).
3. [task-0004](tasks/task-0004.md) — autograd: backpropagation by
   hand, verified against numerical gradients.
4. [task-0005](tasks/task-0005.md) — MLP language model with
   embeddings, cross-entropy loss, training loop.

### M3 — Transformer

From a fixed context window to a tiny GPT that writes text.

1. [task-0006](tasks/task-0006.md) — prediction from N previous
   tokens (fixed context window).
2. [task-0007](tasks/task-0007.md) — self-attention, then a full
   transformer block.
3. [task-0008](tasks/task-0008.md) — tiny GPT: stacked blocks,
   trained on the corpus, generating text.

### M4 — Extensions

What real LLM systems add around the model.

1. [task-0009](tasks/task-0009.md) — BPE subword tokenizer in
   place of character tokens.
2. [task-0010](tasks/task-0010.md) — vector database, similarity
   search and naive RAG on the tiny model.

## Events

One bullet per event: ISO date, an em dash, what happened in a
sentence or two, and a link to the task or artifact that carries
the detail. Newest first; several events on one date are fine.

- 2026-12-30 — <https://ai.isayenko.net> went live from this repo: the
  ontology, the LLM journal and the neural network designer
  ([task-0165](tasks/task-0165.md)).
- 2026-12-18 — Build order agreed: ten steps in four milestones
  (M1–M4), one task per step — see [Planned](#planned) and
  [`tasks/C1.md`](tasks/C1.md).
