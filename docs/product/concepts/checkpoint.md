# Checkpoint

A saved copy of a model's weights, taken during training.

## What it is

Training changes the weights at every step, and a later step is
not always a better one. A checkpoint is a copy of all the
weights as they were at one moment, kept so that training can go
back to it.

The most common use is the *best checkpoint*: remember the lowest
[loss](loss.md) seen so far and the weights that gave it, and
replace both only when a lower loss comes. When training ends,
the model is the best copy, not the last state.

## Why an LLM needs it

Two reasons. The last step of a run may be worse than an earlier
one, so the best weights have to be kept somewhere. And long
training runs get interrupted: with a checkpoint on disk the run
continues from the copy instead of from the start.

## In this project

The figure of
[journal chapter 14](../../journal/neural-network.md#when-to-stop-and-which-weights-to-keep)
([`layer.js`](../../../site/widgets/layer.js)) keeps the best
weights of a run in memory and puts them back when the run ends,
unless "keep the best weights of the run" is unticked. Measured
there: Tent preset, 8 neurons, learning rate 0.001, 10,000
epochs — loss 0.023 at the last epoch, 0.0006 at the best one,
epoch 6,365.

It goes together with [early stopping](early-stopping.md): one
decides when to stop, the other what to keep.

## How real LLMs differ

Checkpoints are files, often many gigabytes each, written every
so many steps. The best one is chosen by the loss on a
[validation set](validation-set.md), not by the training loss.
