# Training loop

The loop that finds a model's parameters: change them a little,
measure the [loss](loss.md), repeat until the loss is small
enough.

## What it is

Four steps, over and over:

1. **Try** — change the parameters a little.
2. **Measure** — compute the loss on the training data.
3. **Keep or undo** — keep the change if the loss went down.
4. **Repeat.**

The words around it:

- *Iteration* (or *step*) — one pass through the loop.
- *Tolerance* — the loss that counts as good enough.
- *Convergence* — the loss has stopped changing much. A run
  *converged* when it reached the tolerance.
- *Loss history* (or *loss curve*) — the loss written down every
  so often, to see whether training still makes progress.

The loop stops when the loss reaches the tolerance or when the
budget of iterations is spent — not when the loss is zero.

## Why an LLM needs it

A count table is filled in one pass with an exact answer. The
parameters of a formula cannot be computed that way: nobody knows
the right values in advance. They can only be improved step by
step, and the loop is how.

## In this project

`Minimize` in
[`HillClimbing`](../../../llm/LearningLlm/HillClimbing.cs) is the
loop. It gets an array of parameters and a function that returns
the loss, and knows nothing else about the model. Step 1 is the
naive one: a random nudge ([hill climbing](hill-climbing.md)).
The loss is the [mean squared error](mean-squared-error.md).
Introduced in [task-0012](../../tasks/task-0012.md).

The `Train` method of
[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs) is the
same loop with a computed step instead of a random nudge
([journal chapter 12](../../journal/neural-network.md#the-loop-predict-compare-adjust)).

`fit-line` and `fit-sine` run it and print the loss history:

| Run | Parameters | Iterations | Final loss |
| --- | ---: | ---: | ---: |
| line `y = 2x + 3`, tolerance 0.0001 | 2 | 256 | 0.000056 |
| sine, chain of 8 segments, tolerance 0.01 | 9 | 113,510 | 0.009998 |

## Example

Fitting `y = 2x + 3` from `k = 0`, `b = 0` (seed 42): the loss
is 27.67 at the start, 6.30 after 100 iterations, 0.43 after 200
and 0.000056 after 256, where it passes the tolerance and the
loop stops with `k = 2.0015`, `b = 2.9922`.

## How real LLMs differ

Same loop, three changes. The change in step 1 is computed, not
guessed: *gradient descent* moves every parameter at once in the
direction that lowers the loss, so there is nothing to undo. The
loss of one iteration is measured on a small random *batch* of
the data, not on all of it. And the scale: millions of iterations
over billions of parameters.
