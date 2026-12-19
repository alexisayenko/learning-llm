# Layer

A row of [neurons](neuron.md) that get the same inputs and work
side by side.

## What it is

The neurons of one layer do not see each other. Each takes the
same inputs, computes its own sum and bend, and returns one
number. The layer's output is that list of numbers.

- A *hidden layer* is a layer in the middle: its outputs go to
  other neurons, not out of the network.
- The *output neuron* (or output layer) comes last and returns
  the answer.
- The *width* of a layer is the number of neurons in it.

The smallest network with a hidden layer has one input `x`, `N`
hidden neurons with ReLU, and one output neuron that adds their
outputs up:

`y = c0 + c1*max(0, w1*x + b1) + ... + cN*max(0, wN*x + bN)`

Every hidden neuron draws one hinge
([activation function](activation-function.md)); the sum is a
polygonal line with up to `N` bends and `N + 1` straight pieces.
It has `3N + 1` parameters: a `w` and a `b` for each hidden
neuron, a `c` for each, and `c0`.

Computing the output from the input, layer by layer, is the
*forward pass*.

## Why an LLM needs it

One neuron gives one bend. A layer gives many, and with enough of
them one hidden layer comes as close as you like to any
continuous path — the *universal approximation theorem*. The
theorem says the numbers exist, not that training finds them.
Layers are also what make the arithmetic regular: a whole layer
is computed at once.

## In this project

One hidden layer with every number trained exists only as an
interactive figure so far, in
[journal chapter 14](../../journal/neural-network.md#14-a-layer-many-hinges-make-a-polygonal-line):
the reader draws a path and the layer fits a polygonal line to
it ([`layer.js`](../../../site/widgets/layer.js)). Its C#
counterpart is still to be written
([task-0019](../../tasks/task-0019.md)).
[`ChainModel`](../../../llm/LearningLlm/ChainModel.cs) is the same
formula with every `w` fixed at 1 and the bends fixed by hand.

## Example

Three hidden neurons, bends at -4, 0 and 4:

`y = max(0, x + 4) - 2*max(0, x) + max(0, x - 4)`

At `x = -6` it gives 0, at `x = 0` it gives 4, at `x = 2` it
gives 6 - 4 = 2, at `x = 6` it gives 10 - 12 + 2 = 0: a tent. 10
parameters.

## Limits

- A bend outside the data is useless: that neuron is sloped
  everywhere or flat everywhere.
- More neurons than the path needs still fit it, with numbers to
  spare.
- The output is one `y` for each `x` and has no jumps
  ([function](function.md)).

## How real LLMs differ

Layers thousands of neurons wide, many of them stacked, each
taking the previous layer's outputs as its inputs. The inputs
are long lists of numbers, not one `x`.
