# Function

A rule that gives each input exactly one output. A
[language model](language-model.md) is one: context in,
[probability distribution](probability-distribution.md) out.

## What it is

Picture two axes, X and Y, and a straight line on the plane. Each
`x` relates to one `y`. The rule for a line is `y = kx + b`: `k`
is the slope, `b` is where the line crosses the Y axis.

- A vertical line is not a function: one `x`, many `y`. So
  `y = kx + b` covers every line except the vertical ones.
- A set of `(x, y)` pairs is a function only if no `x` repeats
  with a different `y`.
- A function can always be given as a plain lookup table. A neat
  formula for the same pairs is not guaranteed.
- A chain of straight segments joined end to end is a *piecewise
  linear function*. With enough segments it comes as close as you
  like to any continuous curve: *piecewise linear approximation*.
- A *knot* is a point where two neighbouring segments meet (the
  two ends count too): `N` segments have `N + 1` knots.
- The whole chain fits in one formula, a sum of bent lines:
  `y = b + c1*max(0, x - x1) + c2*max(0, x - x2) + ...`, one
  term per knot.
- *Fitting* is finding the parameters (`k` and `b`) that make
  the formula match known points — the same thing as training.
  The naive method is *brute-force search*: try every pair and
  keep the one with the lowest [loss](loss.md). It stops working
  beyond a few parameters, which is why gradient descent exists.

## Why an LLM needs it

A table answers only for the inputs written in it. A formula
answers for every input, including ones never seen, and nearby
inputs give nearby outputs. That is what gets a model past
[sparsity](sparsity.md).

## In this project

The count tables of the [bigram model](bigram-model.md) and the
[n-gram](n-gram.md) model are lookup-table functions: context in,
distribution out. They know nothing about a context they never
saw.

A first formula is fitted by search in
[task-0012](../../tasks/task-0012.md): a line and a chain of
segments ([training loop](training-loop.md),
[neural network](neural-network.md)). A formula that predicts
tokens is not built yet. It is planned as tensors
([task-0003](../../tasks/task-0003.md)), autograd
([task-0004](../../tasks/task-0004.md)) and the MLP language
model ([task-0005](../../tasks/task-0005.md)).

## Example

`y = 2x + 1`: `x = 0` gives 1, `x = 3` gives 7, and `x = 1000`
gives 2001 although nobody wrote that pair down. The table
`0 -> 1`, `3 -> 7` holds the same two pairs and has no answer for
1000.

## How real LLMs differ

A neural network is a formula built from many `y = kx + b`
pieces with a simple bend between them, which add up to a
piecewise linear function that fits the data. `k` is called a
*weight*, `b` a *bias*; together they are the parameters. They
are not written by hand but found by training, and a real LLM
has billions of them.
