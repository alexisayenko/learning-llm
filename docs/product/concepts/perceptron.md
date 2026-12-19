# Perceptron

One specific kind of [neuron](neuron.md): a weighted sum plus a
bias, followed by a step. "Neuron" is the general term.

## What it is

Introduced by Frank Rosenblatt in 1958. Two steps:

1. a weighted sum plus a bias, as in any neuron;
2. a step: the output is 1 if the sum is above zero, else 0.

So it answers yes/no questions. It has its own learning rule,
very close to the two update lines of
[gradient descent](gradient-descent.md) for one neuron.

A neuron in general may use any
[activation function](activation-function.md) after the sum, or
none.

## Why an LLM needs it

Through its name more than itself. A *multilayer perceptron*
(MLP) is layers of neurons with smooth bends — a
[neural network](neural-network.md). The name is historical: its
neurons are not strict perceptrons.

## In this project

There is no perceptron in the code.
[`hello-neuron.cs`](../../../llm/neural/hello-neuron.cs) is a
linear neuron trained with the delta rule. Historically that is
closest to ADALINE (Widrow and Hoff, 1960), the perceptron's
sibling. An MLP is built in
[task-0005](../../tasks/task-0005.md). See
[journal chapter 12](../../journal/neural-network.md#is-a-neuron-a-perceptron).

## Example

Weight 1, bias -2: the sum is `x - 2`. At `x = 5` the sum is 3,
above zero, so the output is 1. At `x = 1` the sum is -1, so the
output is 0.

## How real LLMs differ

Real models do not use the step. Their neurons have smooth
bends, and they are arranged in layers — MLPs.
