# Optimizer

The part of training that changes the weights: it takes the
direction for each weight and applies the step.

## What it is

Training is split into four roles:

| Role | Standard name |
|------|---------------|
| holds the weights, computes the output | model ([neuron](neuron.md), layer) |
| measures how wrong the output is | loss function ([loss](loss.md), [mean squared error](mean-squared-error.md)) |
| works out which way to nudge each weight | autograd (backpropagation) |
| applies the nudge | optimizer |

The optimizer does not know what the model computes. It gets a
list of parameters and, for each one, a gradient — which way and
how strongly that parameter affects the loss. Its rule turns the
two into an update. The simplest rule is
[gradient descent](gradient-descent.md):
`parameter -= rate * gradient`.

The [learning rate](learning-rate.md) is a setting of the
optimizer, not of the model.

## Why an LLM needs it

A model has many parameters, in many layers. With the update
rule in one place, every parameter is updated the same way, and
the rule can be changed without touching the model.

## In this project

There is no separate optimizer yet. In
[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs) the
neuron adjusts itself: `AdjustWeights` is the optimizer step,
and `LearningRate` is a property of `Neuron`.

```text
Bias += LearningRate * error;
Weight += LearningRate * error * x;
```

Here `error` is `expected - output` for one point. The loss
itself (the error squared) is never computed. Its slope, the
gradient, is `-2 * error` for `Bias` and `-2 * error * x` for
`Weight`; the two lines step against it, with the 2 folded into
the learning rate.

That is fine for one neuron, and the program is left that way.
One consequence shows in the code: `Predict` is handed the
expected answer, which a model does not need to compute an
output, only so that `AdjustWeights` can use it later
([journal chapter 12](../../journal.md#who-adjusts-the-weights)).

The split is planned: autograd in
[task-0004](../../tasks/task-0004.md), and the MLP of
[task-0005](../../tasks/task-0005.md) is trained by a separate
update step.

## How real LLMs differ

The rule above is called SGD (*stochastic gradient descent*).
Real LLMs mostly use Adam or AdamW, which keep a running average
of past gradients for each parameter and adapt the step size per
parameter. The role is the same: gradients in, updated weights
out.
