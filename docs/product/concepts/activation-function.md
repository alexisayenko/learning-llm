# Activation function

The fixed bend a [neuron](neuron.md) applies to its sum before
returning it.

## What it is

A neuron works in two steps: the sum `s = w*x + b`, then a fixed
rule `f` applied to it, `y = f(s)`. That rule is the activation
function. The simplest useful one is *ReLU* (rectified linear
unit): negative becomes zero, the rest passes through.

`y = max(0, w*x + b)`

On the plane this is a *hinge*: flat at zero on one side of a
point, a straight slope on the other.

- `w` is the slope of the sloped side. Its sign decides which
  side is flat: the left one for `w` above zero, the right one
  for `w` below zero.
- The bend sits where the sum is zero, at `x = -b / w`.
- With `w = 0` there is no bend: the output is `max(0, b)` for
  every `x`.
- The output is never negative.

The activation has no numbers of its own. It is chosen by a
person, as part of the architecture, and never changes during
training; the parameters are still only `w` and `b`.

The common ones:

| Name | Rule | Shape |
| --- | --- | --- |
| step | 1 if the sum is above zero, else 0 | a jump; the [perceptron](perceptron.md)'s |
| sigmoid | `1 / (1 + e^(-s))` | a smooth S from 0 to 1 |
| tanh | `tanh(s)` | a smooth S from -1 to 1 |
| ReLU | `max(0, s)` | a hinge; the usual default |

## Why an LLM needs it

Without it a network is pointless. One linear neuron after
another is `w2*(w1*x + b1) + b2 = (w2*w1)*x + (w2*b1 + b2)`: one
straight line. Any number of linear neurons, in any number of
layers, collapse the same way. The bend is what lets neurons add
up to a chain of segments, and so to any continuous curve
([neural network](neural-network.md)).

## In this project

The bend appears in
[`ChainModel`](../../../llm/LearningLlm/ChainModel.cs) as
`Math.Max(0, x - a)`: ReLU with weight 1 and bias `-a`, both
fixed by hand. One neuron with ReLU and its own `w` and `b` is
shown only as an interactive figure so far, in
[journal chapter 13](../../journal/neural-network.md#13-the-activation-function-one-neuron-draws-a-hinge);
its C# counterpart is still to be written
([task-0018](../../tasks/task-0018.md)).

## Example

`w = 1`, `b = -2`: the sum is `x - 2`. At `x = 0` the sum is -2
and the output is 0; at `x = 2` both are 0; at `x = 5` both are
3. The bend is at `x = -b / w = 2`.

`w = -1`, `b = 2`: the sum is `2 - x`. The bend is at the same
`x = 2`, but now the flat side is on the right.

## Training with ReLU

On the sloped side the neuron learns as a linear one does. On
the flat side the output is 0 and a small change of `w` or `b`
leaves it at 0, so a point there gives no direction and the
weights do not move. A neuron for which every training point is
on the flat side never changes again: a *dead* neuron (the
*dying ReLU* problem).

## How real LLMs differ

Real models mostly use smooth relatives of ReLU, such as GELU:
nearly the same hinge with the corner rounded off. The role is
the same: a fixed bend with no parameters after every sum.
