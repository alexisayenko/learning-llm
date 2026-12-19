# Epoch

One full pass over all the training data.

## What it is

A [training loop](training-loop.md) shows the model its training
points one after another. When every point has been shown once,
one epoch is over. Training usually runs for many epochs.

An epoch is not an *iteration*. An iteration is one update of the
parameters; an epoch holds as many of them as it takes to go
through the data once.

## Why an LLM needs it

The points must take turns. Train on one point until it fits,
then on the next, and the second undoes the first. Going through
all the data again and again, a small step at a time, lets every
point have its say.

## In this project

[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs) has 2
training points and takes the number of epochs as a command-line
argument (`epochsCount`). With 1,000 epochs that is 2,000
updates. The inner loop over the points, in the `Train` method,
is one epoch.

The mistake that showed why: 1,000 updates on (0, 3) and then
1,000 on (1, 5) ended at about `k = 1`, `b = 4` — right for the
second point, wrong for the first. With the points taking turns
the result is `k = 1.998`, `b = 3.001` (printed as `Weight` and
`Bias`). See
[gradient descent](gradient-descent.md).

More epochs help only up to a point: by 10,000 the numbers have
[converged](convergence.md), and 100,000,000 epochs give exactly
the same result.
The table is in
[journal chapter 12](../../journal/neural-network.md#how-many-epochs-are-enough).

## How real LLMs differ

The data is so large that the largest models see most of it only
once — about one epoch, or less. Progress is counted in
iterations (steps), and the order of the data is shuffled.
