# Early stopping

Ending training before the planned number of
[epochs](epoch.md) because the [loss](loss.md) has stopped
improving.

## What it is

The loss does not only fall. Every update looks at one training
point, and helping that point can hurt another, so the loss
wobbles from epoch to epoch. "Stop at the first epoch that is
worse than the one before" would therefore stop almost at once.

The standard rule adds *patience*: remember the best loss so far,
and stop only when it has not improved for `P` epochs in a row.
A small `P` stops too soon; a large one hardly ever stops.

It is not the same as a *tolerance*. A tolerance asks "is the
loss good enough?" and looks at its value. Patience asks "is it
still getting better?" and ignores the value. The two run side
by side, and whichever triggers first ends the run.

## Why an LLM needs it

Epochs after the last improvement cost time and give nothing —
or make the model worse. Early stopping ends the run there, and
together with a [checkpoint](checkpoint.md) of the best weights
it returns the best model of the run, not the last one.

## In this project

The figure of
[journal chapter 14](../../journal/neural-network.md#when-to-stop-and-which-weights-to-keep)
([`layer.js`](../../../site/widgets/layer.js)) has it as a
checkbox, with a patience of 1,000 epochs. Measured there: with
3 neurons on the Wave preset, the naive rule would stop at epoch
2 with loss 12.4; patience 1,000 stops at epoch 2,668 with 2.71.
The same run shows the price: left alone for 100,000 epochs it
reaches 2.39. The table for other patiences is in the chapter.

The figure watches the loss on the points it trains on — it has
no other data.

## How real LLMs differ

They watch the loss on a [validation set](validation-set.md),
not the training loss. The training loss keeps falling while the
model starts to [overfit](overfitting.md); the validation loss
turns up at that moment, and the same patience rule stops the
run there.
