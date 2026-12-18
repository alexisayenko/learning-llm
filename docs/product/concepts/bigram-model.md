# Bigram model

The simplest [language model](language-model.md): it predicts the
next [token](token.md) from the current token alone, using counts.

## What it is

A bigram is a pair of neighbouring tokens. The model is a table
with one row and one column per [vocabulary](vocabulary.md)
entry: the cell at row `a`, column `b` holds how many times `b`
came right after `a` in the [corpus](text-corpus.md).

- **Training** is counting: walk the corpus once, add 1 to the
  cell of every pair.
- **Prediction** is a division: take the row of the current token
  and divide each count by the row's sum. The result is a
  [probability distribution](probability-distribution.md) over
  the next token.

The model has no memory beyond one token. After `о` it predicts
the same thing whatever came before.

## Why an LLM needs it

It doesn't — but a learner does. The bigram model has every part
of the loop (train, predict, [sample](sampling.md), measure the
[loss](loss.md)) with no hidden machinery, and its loss is the
number later models must beat.

## In this project

[`BigramModel`](../../../llm/LearningLlm/BigramModel.cs) holds the
count table; `Train` fills it, `NextTokenProbabilities` turns a
row into probabilities. A token that was never followed by
anything gets a uniform row. The table is saved as a readable TSV
file by
[`BigramModelFile`](../../../llm/LearningLlm/BigramModelFile.cs).
Introduced in [task-0002](../../tasks/task-0002.md).

The sample corpus has 40 tokens, so the table is 40 x 40 = 1600
cells; only 367 of them are non-zero.

## Example

Corpus `abab`: pairs are `ab`, `ba`, `ab`. Row `a` is
`a`=0, `b`=2, so after `a` the model predicts `b` with
probability 1. Row `b` is `a`=1, `b`=0.

## How real LLMs differ

A real LLM conditions on thousands of previous tokens. A table
cannot do that: with 40 tokens, two tokens of context need 1600
rows, ten need 40^10. Neural networks replace the table with a
function that generalizes to contexts never seen.
