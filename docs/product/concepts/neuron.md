# Neuron

The building block of a [neural network](neural-network.md): a
line `kx + b` followed by a bend.

## What it is

Two steps:

1. a line: multiply the input by a *weight* `k` and add a *bias*
   `b`;
2. a bend, the *activation function*. The simplest is ReLU,
   `max(0, ...)`: negative results become 0, the rest pass
   through.

Together: `max(0, kx + b)` — flat on one side of a point, a
straight slope on the other. One neuron gives one bend.

The line alone, without the bend, is not a neuron in the useful
sense: any sum of plain lines is still one line. Fitting one
plain line to points is called *linear regression*.

## Why an LLM needs it

Bent lines added together make a chain of segments, and a chain
with enough segments follows any continuous curve
([function](function.md)). The neuron is the piece that makes a
formula flexible enough to learn from data.

## In this project

There is no `Neuron` class yet. The neurons are the terms of
[`ChainModel`](../../../llm/LearningLlm/ChainModel.cs):
`max(0, x - a)` is a neuron with weight 1 and bias `-a`. Both are
fixed by hand (the knot position); only the multiplier each
neuron's output gets in the sum is learned. Introduced in
[task-0012](../../tasks/task-0012.md). Neurons whose own weight
and bias are learned come with
[task-0005](../../tasks/task-0005.md).

## Example

`max(0, x - 2)`: at `x = 1` it gives 0, at `x = 2` still 0, at
`x = 5` it gives 3. The bend is at `x = 2`.

## How real LLMs differ

A real neuron takes many inputs, each with its own weight:
`k1*x1 + k2*x2 + ... + b`, then the bend. Its weights and bias
are all learned. Real models use smoother bends than ReLU (GELU
is common) and compute a whole layer of neurons at once with
tensors, so single neurons rarely appear in the code.
