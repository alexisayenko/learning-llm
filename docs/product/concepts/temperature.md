# Temperature

A single number that makes [sampling](sampling.md) more cautious
or more adventurous by reshaping the
[probability distribution](probability-distribution.md) first.

## What it is

With temperature `T`, every probability `p` is replaced by
`p^(1/T)`, and the results are divided by their sum so they add
up to 1 again.

- `T = 1` — nothing changes.
- `T < 1` — sharper: likely tokens get more likely, unlikely ones
  fade. As `T` goes to 0 this becomes "always the most likely
  token".
- `T > 1` — flatter: the differences shrink. As `T` grows this
  becomes a uniform pick among all possible tokens.

Temperature never changes the order of the tokens, and a token
with probability 0 stays at 0.

## Why an LLM needs it

One trained model can then be used both ways: low temperature for
safe, repeatable answers, high temperature for variety. The model
itself is not changed — only how its prediction is used.

## In this project

[`Sampler.ApplyTemperature`](../../../llm/LearningLlm/Sampler.cs)
is a pure function from a distribution and `T` to the reshaped
distribution. `bigram-generate --temperature T` uses it.
Introduced in [task-0002](../../tasks/task-0002.md).

## Example

Distribution 0.1, 0.6, 0.3:

- `T = 0.5` squares each number: 0.01, 0.36, 0.09, sum 0.46 —
  giving 0.02, 0.78, 0.20.
- `T = 2` takes square roots: 0.32, 0.77, 0.55, sum 1.64 — giving
  0.19, 0.47, 0.33.

On the sample corpus, at `T = 0.5` the output is mostly short
word-like syllables; at `T = 1.5` rare letter pairs and stray
punctuation show up.

## How real LLMs differ

Real LLMs divide the raw scores (logits) by `T` before softmax.
That is the same operation: dividing a logarithm by `T` is
raising the probability to the power `1/T`.
