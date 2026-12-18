# Mean squared error

A [loss](loss.md) for models that predict a number: the average
of the squared differences between predicted and real values.
Short name: MSE.

## What it is

For every training point `(x, y)`:

1. ask the model for its prediction at `x`;
2. subtract it from the real `y` — the *error*, real minus
   predicted;
3. square it.

The mean squared error is the average of those squares.

Error and loss are not the same. The error belongs to one point
and has a sign (positive: predicted too low; negative: too
high). The loss is one number for
the whole model and is never negative.

- 0 means every prediction is exact; it is never negative.
- Squaring makes too high and too low count the same.
- Squaring also makes big misses count much more than small
  ones: an error of 2 costs 4, an error of 10 costs 100.
- The square root of the MSE is the typical size of an error, in
  the units of `y`: an MSE of 0.01 means "off by about 0.1".

## Why an LLM needs it

A [training loop](training-loop.md) needs one number to push
down. For a model whose output is a number, the MSE is the
standard one. A language model does not use it — see the last
section — but the loop around the loss is the same.

## In this project

`MeanSquaredError.Of` in
[`MeanSquaredError`](../../../llm/LearningLlm/MeanSquaredError.cs)
takes the points and any model function. `fit-line` and
`fit-sine` minimize it. Introduced in
[task-0012](../../tasks/task-0012.md).

Reference values on the sine wave (73 points): the flat line
`y = 0` scores 0.493151; the hand-made chain of 8 segments with
its knots on the curve scores 0.001522.

## Example

Points `(0, 3)`, `(1, 5)`, `(2, 7)`, model `y = 1x + 3`. It
predicts 3, 4, 5; the errors are 0, 1, 2; the squares are 0,
1, 4. MSE = 5 / 3 = 1.67. The model `y = 2x + 3` predicts all
three exactly: MSE = 0.

## How real LLMs differ

An LLM predicts a
[probability distribution](probability-distribution.md), not a
number, so its loss is the average negative log-likelihood of
[loss](loss.md) (cross-entropy). MSE stays the usual loss for
*regression* — predicting quantities such as a price or a
temperature.
