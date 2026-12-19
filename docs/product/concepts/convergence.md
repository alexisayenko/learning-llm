# Convergence

The moment the numbers stop changing in any way that matters —
training has settled on its answer.

## What it is

Early in training every step moves the parameters a lot. Later
the steps get smaller, and at some point they change nothing
worth having. That point is convergence. "The model converged"
means the [loss](loss.md) stopped going down.

The opposite is *divergence*: the numbers run away instead of
settling. Too large a [learning rate](learning-rate.md) causes
it — every step jumps over the answer and lands further away
than before.

Converged does not mean correct. It only means training stopped
making progress; the answer it settled on can still be a bad one.

## Why an LLM needs it

It says when to stop. Before convergence, more training makes
the model better. After it, more training only burns time and
money.

## In this project

[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs), run
with different numbers of [epochs](epoch.md): `k` and `b` move a
lot between 100 and 1,000 epochs, a little between 1,000 and
10,000, and not at all after. The run converged by about 10,000
epochs; 100,000,000 epochs give exactly the same numbers. The
table is in
[journal chapter 12](../../journal/neural-network.md#how-many-epochs-are-enough).

The [training loop](training-loop.md) of chapter 11 decides it
with a *tolerance*: the run counts as converged when the loss
gets below a chosen number, and then stops.

## How real LLMs differ

The loss of a large model almost never goes fully flat — it
keeps creeping down very slowly. So "converged" is a judgment:
the gain is no longer worth the cost. Training watches the loss
on a [validation set](validation-set.md) and stops when it no
longer improves ([early stopping](early-stopping.md)), or simply runs for a number
of steps fixed in advance.
