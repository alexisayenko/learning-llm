# Gradient descent

Training by stepping every parameter in the direction that makes
the error smaller, instead of guessing. The way every neural
network is trained.

## What it is

A [training loop](training-loop.md) with three steps:

1. **Predict** — compute the output with the current parameters.
2. **Compare** — `error = expected - predicted`. Positive means
   too low, negative means too high.
3. **Adjust** — move each parameter a little, in the direction
   that shrinks the error.

The *gradient* of a parameter is the slope of the loss for it:
which way, and how steeply, the loss changes when the parameter
grows. Gradient descent steps *against* the gradient — downhill.
For one [neuron](neuron.md) without a bend, `y = kx + b`, with
the squared error as the loss, the gradient is `-2 * error` for
`b` and `-2 * error * x` for `k`. Stepping against it, with the 2
folded into the rate:

```text
b += rate * error
k += rate * error * x
```

- Raising `b` raises `y`, so `b` moves with the sign of the
  error.
- `k` is multiplied by `x`, so its nudge is `x` times as strong.
  At `x = 0` it is zero; a negative `x` turns it around.
- The step is proportional to the error: big error, big step;
  small error, small step. The numbers settle by themselves.

`rate` is the [learning rate](learning-rate.md). For a single
neuron this rule is also called the *delta rule*. Updating after
every single point, as here, is *stochastic* gradient descent.

## Why an LLM needs it

[Hill climbing](hill-climbing.md) guesses and throws most guesses
away; with many parameters it never finishes. Gradient descent
wastes nothing: every step moves every parameter the right way.

## In this project

[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs), a
single hand-written file: two points of `y = 2x + 3`, (0, 3) and
(1, 5), start at `k = 0`, `b = 0`,
`Optimizer.LearningRate = 0.01`, 1,000 [epochs](epoch.md). In
the code a `Neuron` class holds k as `Weight` and b as `Bias`;
the two update lines are in `Optimizer.AdjustWeights`, a
separate [optimizer](optimizer.md) class. Run with
`dotnet run llm/neural/hello-neuron.cs -- 1000` (the number is
the epoch count):

```text
Epoch max: 1000    Learning rate: 0.01        [k: 1.9976635143676509, b: 3.001454560911526].
```

Compare hill climbing on the same line: 256 tries, 42.2% kept.
Here 2,000 updates, none undone.

## The limit

The two update lines were found by reasoning about one neuron.
With thousands of parameters and bends between them, nobody can
work the directions out by hand.

## How real LLMs differ

The gradients are computed automatically, for any formula — that
is *autograd*, planned in [task-0004](../../tasks/task-0004.md).
The error is measured on a small batch of text, not on one point,
and the plain update is replaced by refined versions of it (such
as Adam). The idea is unchanged.
