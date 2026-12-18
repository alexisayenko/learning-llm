# Validation set

A part of the [corpus](text-corpus.md) held back from training
and used only to measure the model. The rest is the training set;
dividing the corpus this way is the train / validation split.

## What it is

The corpus is cut in two. The model learns from the training part
only. The [loss](loss.md) is then measured on both parts:

- the *training loss* says how well the model fits what it saw;
- the *validation loss* says how well it predicts text it has
  not seen — the thing actually wanted.

## Why an LLM needs it

A loss measured on the training text can be pushed to 0 by
memorizing, so it cannot tell a good model from a copy of the
corpus. Only held-out text reveals
[overfitting](overfitting.md). The validation loss is also how
settings are chosen — here, which `n` is best.

## In this project

`--validation F` of `ngram-train` holds out the last `F` share of
the tokens (default 0.1), rounded down; the counts come only from
the part before it
([`TrainValidationSplit`](../../../llm/LearningLlm/TrainValidationSplit.cs)).
The command prints both losses next to the blind guess `ln(V)`.
Introduced in [task-0011](../../tasks/task-0011.md).

The split is one cut, not a shuffle: text is a sequence, and the
validation part must be text the model has not seen in any form.
The first validation tokens take their context from the end of
the training part.

## Example

The sample corpus has 1457 tokens: 1312 for training, 145 for
validation. The vocabulary still comes from the whole corpus, so
a token met only in the validation part has an id;
[smoothing](smoothing.md) gives it a probability.

## How real LLMs differ

The same split, usually with a third part: a *test set*, touched
only once at the very end, because choosing settings by the
validation loss slowly fits the model to the validation set too.
