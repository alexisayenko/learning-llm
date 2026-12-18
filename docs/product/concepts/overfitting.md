# Overfitting

A model fitting its training text better and better while
predicting new text worse: it memorizes instead of learning.

## What it is

Give a model enough capacity and it can store the training text
itself. Its [loss](loss.md) on that text goes towards 0 — but the
loss on text it has not seen
([validation set](validation-set.md)) stops falling and turns
back up. The gap between the two losses is the measure of
overfitting.

## Why an LLM needs it

The goal is a model of the language, not a copy of the corpus. A
model that replays its training data is useless on any other
text, and reproduces the training text word for word.

## In this project

Raising `n` of the [n-gram](n-gram.md) model shows it directly:
at large `n` nearly every context occurs once
([sparsity](sparsity.md)), so the only continuation the model
knows is the one in the corpus. `ngram-generate --corpus FILE`
measures the copying: the longest run of generated text found
word for word in the corpus
([`Memorization`](../../../llm/LearningLlm/Memorization.cs)).
Introduced in [task-0011](../../tasks/task-0011.md).

On the sample corpus (blind guess 3.69):

| n | Train loss | Validation loss | Longest copied run |
| ---: | ---: | ---: | ---: |
| 2 | 2.23 | 2.98 | 5 of 300 |
| 5 | 0.42 | 2.97 | 17 of 300 |
| 20 | 0.33 | 2.99 | 18 of 300 |

The train loss falls sevenfold; the validation loss does not
move. The copied runs stay short only because
[smoothing](smoothing.md) keeps knocking the copy off its track.

## How real LLMs differ

Same effect, same test. The remedies are more data, a smaller
model, stopping the training when the validation loss turns up
(early stopping), and regularization such as dropout.
