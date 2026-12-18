# Hill climbing

A search that makes a small random change and keeps it only if
the result got better. A kind of *random search*; the most naive
way to run a [training loop](training-loop.md).

## What it is

Start from any parameters. Then repeat:

1. pick one parameter at random;
2. move it by a small random amount — a *nudge*;
3. measure the [loss](loss.md);
4. lower than before: keep the nudge. Otherwise undo it.

The loss never goes up, so the search only ever walks downhill.
(The name comes from maximizing a score — climbing. Minimizing a
loss is the same walk upside down.)

It needs nothing but the loss itself: no formula for the model,
no mathematics. Compare *grid search* (brute force), which tries
every combination on a regular grid: exact on the grid, but the
number of tries explodes with every added parameter.

## Why an LLM needs it

It does not — and seeing why is the point. Hill climbing shows
that training can be automated at all, and then shows the limit
that gradient descent exists to remove.

## In this project

[`HillClimbing`](../../../llm/LearningLlm/HillClimbing.cs):
starts from zeros, nudges one parameter by up to ±0.1, random
numbers from a seed so a run can be repeated. Grid search for
comparison is in
[`GridSearch`](../../../llm/LearningLlm/GridSearch.cs).
Introduced in [task-0012](../../tasks/task-0012.md).

Measured with seed 42, loss =
[mean squared error](mean-squared-error.md):

| Run | Parameters | Iterations | Nudges kept | Final loss |
| --- | ---: | ---: | ---: | ---: |
| line, grid search | 2 | 121 tries | — | 0 |
| line, hill climbing | 2 | 256 | 42.2% | 0.000056 |
| sine, 8 segments | 9 | 113,510 | 2.3% | 0.009998 |
| sine, 8 segments, no tolerance | 9 | 5,000,000 | 0.4% | 0.001236 |

## The limit

Most tries are wasted. On the sine chain one multiplier turns the
whole chain to the right of its knot, so a nudge that helps in
one place hurts in another and is undone. Real progress needs
several parameters to move together, and the search moves one,
blindly. A hand-made chain with its knots on the curve scores
0.001522; the search needs between 3.5 and 4 million iterations
to get past it. More parameters
help it far less than they should.

It can also stop too early in general: at a point where every
small nudge makes things worse, although a better answer exists
further away — a *local minimum*.

## How real LLMs differ

They never guess. *Gradient descent* computes, for every
parameter, which way to move it so that the loss falls, and moves
all of them at once — planned in
[task-0004](../../tasks/task-0004.md). Random search survives in
small corners, such as trying out training settings.
