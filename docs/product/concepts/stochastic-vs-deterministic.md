# Stochastic vs deterministic

Deterministic means the same input always gives the same output.
Stochastic means chance is involved, so the output can differ
from run to run.

## What it is

A [language model](language-model.md)'s prediction is
deterministic: the same context always gives the same
[probability distribution](probability-distribution.md). The
choice of the next token from that distribution can go either
way:

- **Deterministic (greedy)** — always take the most likely token.
  No randomness; the same start gives the same text every time.
- **Stochastic** — [sample](sampling.md) from the distribution.
  Each run can take a different path.

A **seed** sits in between. Computer randomness is produced by a
formula that starts from a number, the seed. The same seed gives
the same "random" numbers, so a stochastic run can be repeated
exactly.

## Why an LLM needs it

Greedy text is repeatable but dull, and it falls into loops.
Sampled text is varied but can wander. Knowing which mode is on
explains why the same question to a chatbot gets different
answers, and why tests need a fixed seed.

## In this project

`bigram-generate --greedy` uses `Sampler.Greedy` (ties go to the
lowest id); otherwise it samples with `--seed S`, 42 by default,
and prints the seed
([`Sampler`](../../../llm/LearningLlm/Sampler.cs),
[`BigramGenerateStep`](../../../llm/LearningLlm/BigramGenerateStep.cs)).
Introduced in [task-0002](../../tasks/task-0002.md).

## Example

Greedy generation from the sample-corpus model, starting at `с`:

```text
сто в в в в в в в в в в в в в в в в
```

A [bigram model](bigram-model.md) sees only the last token, so
greedy must repeat as soon as a token comes back: space leads to
`в`, `в` leads to space, forever. Sampling with seed 42 gives
`ста м жни сибовего спи вори` at temperature 1.5 — and gives it
again on every run with that seed.

## How real LLMs differ

The same split. Chat products sample, which is why answers vary;
[temperature](temperature.md) near 0 makes them almost
deterministic. Real greedy output loops less, because the model
sees a long context rather than one token.
