# Sparsity

Data sparsity: the more precisely a situation is described, the
fewer examples of it the [corpus](text-corpus.md) contains.

## What it is

An [n-gram](n-gram.md) model with a context of `n - 1` tokens has
`V^(n-1)` possible contexts. The corpus has a fixed number of
tokens, so as `n` grows:

- almost all possible contexts never occur;
- most contexts that do occur, occur exactly once.

A context seen once gives a count of 1 — a single quotation, not
a statistic about the language.

## Why an LLM needs it

Sparsity is the wall that count tables hit, and the reason a
[language model](language-model.md) has to generalize: answer
sensibly for a context it never saw, by treating it like similar
ones. A table cannot — each context is a separate row.

## In this project

`ngram-train` prints the possible contexts, the distinct contexts
seen and the share seen exactly once
([`NgramTrainStep`](../../../llm/LearningLlm/NgramTrainStep.cs)).
It is also why the model file is sparse — one line per n-gram
that occurs — instead of a full table. Introduced in
[task-0011](../../tasks/task-0011.md).

On the sample corpus (1312 training tokens, 40 tokens in the
vocabulary):

| n | Possible contexts | Seen | Seen once |
| ---: | ---: | ---: | ---: |
| 2 | 40 | 39 | 5.1% |
| 3 | 1,600 | 350 | 39.7% |
| 5 | 2,560,000 | 1,089 | 87.5% |
| 12 | 4.2 × 10^17 | 1,298 | 99.8% |

Unseen contexts are handled by backoff and
[smoothing](smoothing.md).

## How real LLMs differ

The problem is worse — contexts of thousands of tokens are all
unique — and it is solved differently: tokens become
*embeddings*, lists of numbers in which similar tokens are close,
so the network's answer for a new context is close to its answer
for similar ones.
