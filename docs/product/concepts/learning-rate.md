# Learning rate

The small number that says how much of the error one training
step corrects.

## What it is

In [gradient descent](gradient-descent.md) every update is
`parameter += rate * gradient`. The gradient gives the direction;
the learning rate gives the size of the step.

- **Too large** — the parameters jump over the answer and back,
  or fly away from it (*divergence*, the opposite of
  [convergence](convergence.md)).
- **Too small** — every step is right, but training takes very
  long. It also stops further from the answer: the update
  `rate * error` becomes too small for a `double` to add while
  the error is still large. Smaller is not more precise.

It is not learned by the model. A person picks it before
training, usually by trying several; such a setting is called a
*hyperparameter*.

In the standard design the rate is a setting of the
[optimizer](optimizer.md) — the part that applies the step — not
of the neuron.

## Why an LLM needs it

One point of training data is only a hint. A small rate lets
each point pull the parameters a little, so that no single point
undoes what the others taught.

## In this project

`Optimizer.LearningRate = 0.01` in
[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs). The
rate is a property of the `Optimizer` class, and its
`AdjustWeights` uses it, where `Weight` is k and `Bias` is b:

```text
neuron.Bias += LearningRate * error;
neuron.Weight += LearningRate * error * x;
```

With 1,000 [epochs](epoch.md) it reaches `k = 1.998`,
`b = 3.001` for the line `y = 2x + 3` (printed as `Weight` and
`Bias`).

Measured on these two points: the final error is about
`2.2e-16 / rate`. Rate 0.0001 stops 2.2e-12 from `b = 3`, rate
0.01 stops 2.2e-14 away, rate 1 lands on exactly 2 and 3 in two
epochs, and above 1.5 the numbers diverge. These thresholds
belong to this data set only — see
[journal chapter 12](../../journal/neural-network.md#a-smaller-learning-rate-is-not-more-precise).

## How real LLMs differ

Much smaller rates, around 0.0001, and not fixed: the rate
usually rises for a short time at the start and then falls as
training goes on — a *learning rate schedule*. One rate for all
parameters is a convention, not a requirement:
[optimizers](optimizer.md) such as Adam adapt the step size for
each parameter automatically.
