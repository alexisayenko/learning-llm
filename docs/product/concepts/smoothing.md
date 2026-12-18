# Smoothing

Moving a little probability from what was seen to what was not,
so that nothing the model might meet has probability 0.

## What it is

A count-based model gives probability 0 to any continuation it
never saw. One such token in new text makes the
[loss](loss.md) infinite, and a context never seen at all has no
counts to divide. Two standard repairs:

- **Add-k smoothing.** Pretend every token followed every context
  `k` more times than it did:
  `P = (count(context, next) + k) / (count(context) + k * V)`.
  The probabilities still sum to 1.
- **Backoff.** If the context never occurred, drop its oldest
  token and ask again with the shorter context, down to the empty
  one.

## Why an LLM needs it

Any model judged on text it was not trained on must not rule out
what it happens not to have seen
([sparsity](sparsity.md) guarantees there is plenty of that).

## In this project

`NextTokenProbabilities` in
[`NgramModel`](../../../llm/LearningLlm/NgramModel.cs) applies
add-k to the longest context that was seen; `--smoothing K` of
`ngram-train` sets `k` (default 0.01; 0 switches it off, and the
validation loss is then reported as infinite). Introduced in
[task-0011](../../tasks/task-0011.md).

The price: with a vocabulary of 42 and `k = 0.01`, a context seen
once keeps 1.01 / 1.42 = 71% for the token it saw and gives 29%
to the other 41.

## Example

Vocabulary of 7, context `ма` seen twice (`м` once, space once),
`k = 0.01`: `м` gets 1.01 / 2.07 = 0.488, a token never seen
after `ма` gets 0.01 / 2.07 = 0.005.

## How real LLMs differ

A neural network never outputs an exact 0 — its final step
(softmax) gives every token some probability — so no add-k is
needed. Smoothing survives in other forms, e.g. label smoothing
during training.
