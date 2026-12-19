# Concepts

Domain nouns — stable things the product reasons about,
independent of any UI. One file per concept.

Audience: developers and agents working on the codebase. Concepts
are the durable vocabulary the product is built around; features
([`../features/`](../features/)) act on concepts.

## What a concept is

A concept is a *noun* in the product vocabulary — a thing that
exists in the product's mental model and persists across UIs and
features. Each file covers data model, invariants, edge cases,
and constraints.

In this project the concepts are the LLM ideas being learned.
Each file is written when the concept is first implemented, and
records what was learned: what it is, why an LLM needs it, how
this project does it, how real LLMs differ.

## Index

- [Text corpus](text-corpus.md) — the text a model learns from
- [Text normalization](text-normalization.md) — cleaning the
  corpus to shrink the vocabulary
- [Token](token.md) — the unit of text a model works with
- [Tokenizer](tokenizer.md) — text to token ids and back
- [Vocabulary](vocabulary.md) — the fixed set of tokens and
  their ids
- [Language model](language-model.md) — predicting the next token
- [Bigram model](bigram-model.md) — the simplest language model,
  built from counts
- [N-gram](n-gram.md) — a run of n tokens; predicting from the
  previous n - 1
- [Sparsity](sparsity.md) — longer contexts have fewer examples
- [Smoothing](smoothing.md) — keeping unseen continuations from
  getting probability 0
- [Probability distribution](probability-distribution.md) — how
  likely each token is to come next
- [Sampling](sampling.md) — picking a token from a distribution
- [Temperature](temperature.md) — making sampling more cautious
  or more adventurous
- [Loss](loss.md) — one number for how badly a model predicts
- [Validation set](validation-set.md) — text held back from
  training to measure the model
- [Overfitting](overfitting.md) — memorizing the training text
  instead of learning from it
- [Stochastic vs deterministic](stochastic-vs-deterministic.md)
  — generation with and without chance
- [Function](function.md) — a rule that gives each input exactly
  one output; a table or a formula
- [Mean squared error](mean-squared-error.md) — a loss for
  models that predict a number
- [Training loop](training-loop.md) — try, measure the loss,
  repeat until it is small enough
- [Hill climbing](hill-climbing.md) — random nudges, kept only
  when the loss drops
- [Gradient descent](gradient-descent.md) — step every parameter
  the way that shrinks the error
- [Learning rate](learning-rate.md) — how big each training step
  is
- [Optimizer](optimizer.md) — the part of training that applies
  the step to the weights
- [Epoch](epoch.md) — one full pass over the training data
- [Convergence](convergence.md) — the numbers stop changing;
  training has settled
- [Neuron](neuron.md) — a line followed by a bend
- [Activation function](activation-function.md) — the fixed
  bend after the sum; ReLU turns a line into a hinge
- [Perceptron](perceptron.md) — a neuron whose bend is a step:
  it answers yes or no
- [Layer](layer.md) — a row of neurons side by side; a hidden
  layer of hinges adds up to a polygonal line
- [Neural network](neural-network.md) — a formula built from
  neurons, with trained numbers

The full list still to cover is in
[`../README.md`](../README.md#concepts-to-cover).

## What a concept is not

- **Not a feature** — features are verbs (capabilities). They
  live in [`../features/`](../features/).
- **Not a screen** — screens are pages where concepts and
  features are exposed. They live in
  [`../../ui-ux/screens/`](../../ui-ux/screens/).
- **Not implementation detail** — concepts describe the product's
  view of the noun, not the database table. The data model in a
  concept doc is product-shaped, not storage-shaped.

## Naming convention

File name = the concept name in `kebab-case.md`
(e.g. `token.md`, `vocabulary.md`, `text-corpus.md`).

Singular nouns. The folder is plural; the files are singular.

## File structure

Each concept file is project-specific. Sections emerge from
what the concept actually needs — a static reference noun has
a different shape from a stateful entity, and concepts within
the same project often differ from each other. Don't impose a
fixed skeleton.

The only convention: lead with the concept name as `# Title`
and a one-line definition underneath, so a reader knows what
they're looking at without reading further.

```markdown
# <Concept name>

One-line definition. What this noun *is* in product terms.

[concept-specific sections — pick what fits this concept]
```

## Glossary

Project terms (the domain's own words, axis and state names,
synonyms) are defined once in a `glossary.md` here — one short
entry per term, linking to the concept file that specifies it at
length. Don't pre-create; add it when the first term needs a
single home. Where a doc's wording and the glossary disagree, fix
the doc.

## Adding a new concept

1. A domain noun emerges in design or implementation.
2. Create `concepts/<noun>.md` (kebab-case, singular).
3. Cross-link from any feature specs that act on it.
