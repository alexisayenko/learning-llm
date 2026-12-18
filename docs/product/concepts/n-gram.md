# N-gram

A run of `n` neighbouring [tokens](token.md). An n-gram model
predicts the next token from the previous `n - 1`, using counts.

## What it is

Split every run of `n` tokens into two parts: the first `n - 1`
are the *context*, the last one is what came next. The model
counts, for every context that occurs, which tokens followed it
and how often. Prediction divides those counts by the context's
total, giving a
[probability distribution](probability-distribution.md).

- `n = 1` (unigram): no context, only how common each token is.
- `n = 2` (bigram): one token of context — the
  [bigram model](bigram-model.md).
- `n = 3` (trigram): two tokens of context, and so on.

`n` is the number of tokens counted together, not the size of a
token. Character tokens with `n = 3` and word tokens with `n = 2`
are different models.

## Why an LLM needs it

It doesn't use one — but the n-gram model shows both that more
context gives better text and why a table cannot deliver it: the
number of possible contexts is `V^(n-1)`, and almost none of them
ever occur ([sparsity](sparsity.md)).

## In this project

[`NgramModel`](../../../llm/LearningLlm/NgramModel.cs) stores only
the n-grams that occur, with [smoothing](smoothing.md) and
backoff for the rest. `ngram-train --n N` writes one sparse file
per `n`, e.g.
[`sample.3gram.tsv`](../../../llm/data/sample.3gram.tsv).
Introduced in [task-0011](../../tasks/task-0011.md).

`n` has no cap in the code. A text of `T` tokens holds `T - n + 1`
runs of length `n`, so the corpus is the limit: the distinct
contexts never outnumber the tokens.

## Example

`мама мыла раму`, `n = 3`: after the context `ам` come `а` (in
`мама`) and `у` (in `раму`), once each — 0.5 and 0.5. After `мы`
comes `л`, always.

## How real LLMs differ

They also predict from previous tokens, but thousands of them,
and they compute the distribution with a neural network instead
of looking up a stored context.
