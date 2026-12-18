# Probability distribution

A list of numbers, one per possible outcome, each between 0 and 1
and all adding up to 1.

## What it is

Each number says how likely its outcome is: 0 means never, 1
means always. Because exactly one outcome happens, the numbers
sum to 1.

For a [language model](language-model.md) the outcomes are the
[tokens](token.md) of the [vocabulary](vocabulary.md): the
distribution has one probability per token and describes what may
come next.

Two extreme shapes are worth knowing:

- **Uniform** — every outcome equally likely. With 40 tokens,
  each gets 1/40. This is "no idea at all".
- **One-hot** — one outcome has probability 1, the rest 0. This
  is "completely sure".

## Why an LLM needs it

Text is not predictable with certainty: after `по` many letters
are possible. A distribution lets the model say "probably this,
maybe that", which is both more honest than one guess and exactly
what [sampling](sampling.md) and the [loss](loss.md) work with.

## In this project

`NextTokenProbabilities` in
[`BigramModel`](../../../llm/LearningLlm/BigramModel.cs) returns
the distribution as a `double[]` indexed by token id: counts of
one row divided by the row's sum. Introduced in
[task-0002](../../tasks/task-0002.md).

## Example

Counts after `а`: `б` 6 times, `в` 3 times, `г` once — 10 in
total. The distribution is `б`=0.6, `в`=0.3, `г`=0.1, and 0 for
every other token.

In the sample corpus, after a full stop comes a space (0.630) or
a newline (0.370) and nothing else.

## How real LLMs differ

A neural network outputs raw scores (logits), one per token, that
can be any number. A function called softmax turns them into a
distribution. The result is used the same way as here.
