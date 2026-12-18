# Sampling

Picking one outcome at random from a
[probability distribution](probability-distribution.md), so that
likely outcomes are picked often and unlikely ones rarely.

## What it is

Think of a wheel of fortune whose sectors are as wide as the
probabilities. Spin it; where it stops is the sample. An outcome
with probability 0.6 wins about 6 spins out of 10.

In code: draw a random number between 0 and 1, then walk through
the probabilities adding them up, and stop at the first token
where the running total passes the random number.

## Why an LLM needs it

A [language model](language-model.md) only outputs a
distribution. To write text, one token has to be chosen from it,
appended, and the model asked again. Always choosing the single
most likely token (greedy) is the alternative, and it tends to
loop — see
[stochastic vs deterministic](stochastic-vs-deterministic.md).

## In this project

[`Sampler.Sample`](../../../llm/LearningLlm/Sampler.cs) does the
walk described above with a `System.Random`. `Sampler.Greedy`
returns the most likely token instead. `BigramModel.Generate`
calls one of them once per token. Introduced in
[task-0002](../../tasks/task-0002.md).

Before sampling, [temperature](temperature.md) may reshape the
distribution.

## Example

Distribution `а`=0.1, `б`=0.6, `в`=0.3. Running totals: 0.1, 0.7,
1.0. Random number 0.05 picks `а`; 0.42 picks `б`; 0.93 picks
`в`.

## How real LLMs differ

The mechanism is the same. Real systems usually trim the
distribution first — top-k keeps the k most likely tokens, top-p
keeps the smallest set whose probabilities add up to p — so the
long tail of very unlikely tokens is never picked.
