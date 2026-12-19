# Neural network

A formula built from many [neurons](neuron.md), whose numbers
are found by training, not written by hand.

## What it is

Two separate things together:

- the *architecture* — the shape of the formula: how many
  neurons, and how they are connected;
- the *parameters* — the numbers inside it: every weight and
  every bias. Loosely, people call all of them "the weights".

The numbers alone are not the network. Saved to a file they are
a *weights file* (a *checkpoint*), and they mean nothing without
the formula they go into.

The smallest useful shape: the input goes to a row of neurons —
a *hidden [layer](layer.md)* — and their outputs are added up,
each multiplied by its own weight, plus one bias. That adding up
is itself a neuron — the *output neuron*, with the hidden
neurons' outputs as its inputs. So a network is neurons feeding
neurons: functions inside a function, nested one level deeper
with every layer.

A hidden neuron does not see the error directly. Training passes
it back from the output, layer by layer, to work out each
weight's share of it — *backpropagation*.

The words around it:

| Plain words | Standard name |
| --- | --- |
| `kx + b` followed by a bend | neuron |
| `k` | weight |
| `b` | bias |
| the bend `max(0, ...)` | [activation function](activation-function.md) (ReLU) |
| finding the numbers with a loop | training |
| the number that says how wrong we are | [loss](loss.md) |
| the numbers training ends with | the trained model, "the weights" |

## Why an LLM needs it

A count table knows only the contexts written in it
([sparsity](sparsity.md)). A formula answers for every input, and
a neural network is a formula flexible enough to take almost any
shape — a [function](function.md) that is learned.

## In this project

The chain of
[`ChainModel`](../../../llm/LearningLlm/ChainModel.cs) is a
neural network with one input, one hidden layer and one output:

`y = b + c1*max(0, x - a1) + c2*max(0, x - a2) + ...`

Each `max(0, x - a)` is a neuron. With 8 segments there are 8
neurons and 9 learned parameters (`b` and 8 multipliers); the
knot positions `a` are fixed, not learned. `fit-sine` trains it
on a sine wave with a [training loop](training-loop.md) and
prints the numbers; it does not save them to a file. Introduced
in [task-0012](../../tasks/task-0012.md).

One hidden layer with every weight and bias learned is drawn,
not yet coded, in
[journal chapter 14](../../journal/neural-network.md#14-a-layer-many-hinges-make-a-polygonal-line).
A network that predicts tokens, with all its weights learned, is
[task-0005](../../tasks/task-0005.md).

## Example

The 4-segment chain of the journal:

`y = 6*max(0, x) - 4*max(0, x - 2) - 4*max(0, x - 4) - 4*max(0, x - 6)`

Four neurons. At `x = 3`: 6*3 - 4*1 = 14.

## How real LLMs differ

Many inputs and many outputs instead of one each, many layers
stacked, billions of parameters, and an architecture — the
transformer — with more kinds of pieces than neurons alone. The
split is the same: the architecture is code, the weights are a
file, and an LLM is both.
