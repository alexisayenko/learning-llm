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
  long.

It is not learned by the model. A person picks it before
training; such a setting is called a *hyperparameter*.

## Why an LLM needs it

One point of training data is only a hint. A small rate lets
each point pull the parameters a little, so that no single point
undoes what the others taught.

## In this project

`0.01` in
[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs):

```text
b += 0.01 * error;
k += 0.01 * error * x;
```

With 1,000 [epochs](epoch.md) it reaches `k = 1.998`,
`b = 3.001` for the line `y = 2x + 3`.

## How real LLMs differ

Much smaller rates, around 0.0001, and not fixed: the rate
usually rises for a short time at the start and then falls as
training goes on — a *learning rate schedule*.
