# Product

A naive, self-made ("poor man's") LLM, built step by step as a way
to learn how LLMs work. Academic research only: the tension is
between building something that runs and keeping every part simple
enough to understand fully.

Purpose: turn LLM vocabulary into working knowledge — each concept
below is explained and, where it makes sense, implemented by hand.

## Concepts to cover

Initial list:

- LLM / AI
- Machine learning
- [Neural network](concepts/neural-network.md),
  [neuron](concepts/neuron.md),
  [activation function](concepts/activation-function.md),
  [perceptron](concepts/perceptron.md)
- Transformer
- [Text corpus](concepts/text-corpus.md)
- [Text normalization](concepts/text-normalization.md)
- [Token](concepts/token.md), [tokenizer](concepts/tokenizer.md),
  [vocabulary](concepts/vocabulary.md)
- [Language model](concepts/language-model.md),
  [bigram model](concepts/bigram-model.md),
  [n-gram](concepts/n-gram.md)
- [Probability distribution](concepts/probability-distribution.md)
- Context
- [Function](concepts/function.md)
- Tensor
- Vector database
- [Stochastic vs deterministic](concepts/stochastic-vs-deterministic.md)

Candidates to add:

- Embedding
- Attention
- Parameters / weights
- Training: [loss](concepts/loss.md),
  [mean squared error](concepts/mean-squared-error.md),
  [training loop](concepts/training-loop.md),
  [hill climbing](concepts/hill-climbing.md),
  [gradient descent](concepts/gradient-descent.md),
  [learning rate](concepts/learning-rate.md),
  [optimizer](concepts/optimizer.md),
  [epoch](concepts/epoch.md),
  [convergence](concepts/convergence.md),
  [early stopping](concepts/early-stopping.md),
  [checkpoint](concepts/checkpoint.md), backpropagation
- [Sparsity](concepts/sparsity.md),
  [smoothing](concepts/smoothing.md)
- [Validation set](concepts/validation-set.md),
  [overfitting](concepts/overfitting.md)
- Inference, [sampling](concepts/sampling.md),
  [temperature](concepts/temperature.md)
- Fine-tuning
- Prompt
- Hallucination
- RAG

For the wider docs/ map and what-lives-where, see
[`../README.md`](../README.md).

## Folder map

The product subtree (full docs tree in
[`../README.md#subtree-map`](../README.md#subtree-map)):

```text
product/
├── README.md      # this file — core idea + product-section glossary
├── concepts/      # one file per domain noun — entry: concepts/README.md
└── features/      # one file per product capability — entry: features/README.md
```

## Glossary

Vocabulary for the product section. Domain words ("painting",
"garment", "palette") are *concept names* — they belong in
[`concepts/`](concepts/), not here.

The product taxonomy is a four-level chain — each level composes
the next. See [`../README.md#glossary`](../README.md#glossary)
for the cross-tree index.

- **Concept** — a *noun* in the product vocabulary — a stable
  thing the product reasons about, independent of any UI. One file
  per concept in [`concepts/`](concepts/). Covers data model,
  invariants, edge cases.
- **Feature** — a *verb* — the smallest unit that delivers value
  to the user. One file per feature in [`features/`](features/).
  A feature acts on one or more concepts.
- **Screen** — a *place* — a UI page where features get exposed.
  One file per screen in
  [`../ui-ux/screens/`](../ui-ux/screens/). A single feature can
  appear on multiple screens; a single screen hosts multiple
  features.
- **Journey** — a *sequence* — a path the user takes across
  multiple screens (onboarding, first-add → save, recovery flow).
  Journeys live in
  [`../ui-ux/journeys.md`](../ui-ux/journeys.md) (one section per
  journey, extracts to `journeys/` when they grow). A journey threads
  screens; defined and detailed in
  [`../ui-ux/README.md`](../ui-ux/README.md).
- **Constraint** — a self-imposed product limit ("we won't do X,
  even though we technically could"). Distinct from *compliance*
  (externally imposed; lives in
  [`../business/compliance.md`](../business/compliance.md)).

The chain in one line: **concept = noun, feature = verb,
screen = place, journey = sequence**. If you can phrase the spec
as "the user can [verb]", it's a feature. If it's "the thing
called [noun]", it's a concept. If it's "the page where the user
is when they do it", it's a screen. If it's "the path from one
page to the next", it's a journey.

For **Concerns** — the cross-cutting work-area axis used in task
frontmatter (orthogonal to product sections) — see
[`../concerns.md`](../concerns.md).

## Constraints

Self-imposed product limits — things we won't do even though we
technically could. Externally-imposed obligations (licensing,
compliance, attribution) live in
[`../business/compliance.md`](../business/compliance.md), not here.

- **[TODO: load-bearing constraint — e.g. "free X, paid Y", "no
  live data", "single-user only" — the tension that shapes
  feature scope]**
- **[TODO: secondary constraint, or remove this bullet if none]**
