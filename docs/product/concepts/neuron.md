# Neuron

The building block of a [neural network](neural-network.md): a
line `kx + b` followed by a bend.

## What it is

Two steps:

1. a line: multiply the input by a *weight* `k` and add a *bias*
   `b`;
2. a bend, the [*activation function*](activation-function.md).
   The simplest is ReLU, `max(0, ...)`: negative results become
   0, the rest pass through.

Together: `max(0, kx + b)` — flat on one side of a point, a
straight slope on the other. One neuron gives one bend.

So a neuron is a small [function](function.md) with adjustable
numbers inside. `x` is its input; `k` and `b` are its
*parameters* — its own numbers, which training searches for. Most
texts write the weight as `w`: `f(w*x + b)`.

The name is historical: in 1943 McCulloch and Pitts modelled a
brain cell as a sum of incoming signals that "fires" past a
threshold. The analogy does not go far — real neurons send timed
spikes and do not learn this way — and researchers often say
*unit*.

The line alone, without the bend, is not a neuron in the useful
sense: any sum of plain lines is still one line. Fitting one
plain line to points is called *linear regression*.

## Why an LLM needs it

Bent lines added together make a chain of segments, and a chain
with enough segments follows any continuous curve
([function](function.md)). The neuron is the piece that makes a
formula flexible enough to learn from data.

## In this project

There is no `Neuron` class in the main solution yet. There the
neurons are the terms of
[`ChainModel`](../../../llm/LearningLlm/ChainModel.cs):
`max(0, x - a)` is a neuron with weight 1 and bias `-a`. Both are
fixed by hand (the knot position); only the multiplier each
neuron's output gets in the sum is learned. Introduced in
[task-0012](../../tasks/task-0012.md).

The first neuron whose own weight and bias are learned is
already here, outside the main solution:
[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs) is
exactly one neuron — one input `x`, one weight `k`, one bias `b`,
no bend, two parameters. Its `Neuron` class is the neuron, with
k as `Weight` and b as `Bias`, and `Predict(x)` computes the
output. The `Train` method is the training loop around it
([journal chapter 12](../../journal/neural-network.md#what-we-have-here-is-one-neuron)).
In the standard design a neuron only holds its weights and
computes the output; it does not train itself. Adjusting the
weights is the job of an [optimizer](optimizer.md). Ours follows
that: the adjusting is in a separate `Optimizer` class, in
`Optimizer.AdjustWeights`.
One neuron with a bend is drawn, not yet coded, in
[journal chapter 13](../../journal/neural-network.md#13-the-activation-function-one-neuron-draws-a-hinge).
Many such neurons side by side are a [layer](layer.md), drawn in
[journal chapter 14](../../journal/neural-network.md#14-a-layer-many-hinges-make-a-polygonal-line);
in code they come with [task-0005](../../tasks/task-0005.md).

A neuron whose bend is a step is a
[perceptron](perceptron.md).

## Example

`max(0, x - 2)`: at `x = 1` it gives 0, at `x = 2` still 0, at
`x = 5` it gives 3. The bend is at `x = 2`.

## How real LLMs differ

A real neuron takes many inputs, each with its own weight:
`k1*x1 + k2*x2 + ... + b`, then the bend. Its weights and bias
are all learned. Real models use smoother bends than ReLU (GELU
is common) and compute a whole layer of neurons at once with
tensors, so single neurons rarely appear in the code.
