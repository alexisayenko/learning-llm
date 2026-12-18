# Loss

One number that says how badly a model predicts a text: lower is
better. Here it is the average negative log-likelihood.

## What it is

Walk through the text. At every position, ask the
[language model](language-model.md) for its
[distribution](probability-distribution.md) and look up the
probability `p` it gave to the token that actually came next.
Score that position as `-ln(p)`:

- `p = 1` (sure and right) scores 0;
- `p = 0.5` scores 0.69;
- `p = 0.01` (almost ruled out the truth) scores 4.6;
- `p = 0` scores infinity.

The loss is the average score over all positions. The unit is
the *nat*, because the logarithm is the natural one.

## Why an LLM needs it

Training needs a single number to push down, and comparing two
models needs a single number to compare. The loss is both.

Two reference points give it meaning:

- A model that guesses uniformly among `V` tokens has loss
  `ln(V)`. Anything above that is worse than knowing nothing.
- `e^loss` is the number of equally likely tokens the model is,
  on average, hesitating between.

## In this project

`AverageNegativeLogLikelihood` in
[`BigramModel`](../../../llm/LearningLlm/BigramModel.cs).
`bigram-train` prints it next to `ln(V)`. Introduced in
[task-0002](../../tasks/task-0002.md).

On the sample corpus the [bigram model](bigram-model.md) scores
2.2463 against a uniform guess of ln(40) = 3.6889: knowing one
previous character narrows 40 choices down to about 9.5.

The loss is measured on the same text the counts came from, so
it flatters the model. A pair never seen in training has
probability 0 and makes the loss infinite on new text.

## Example

Model trained on `aab`: after `a` comes `a` or `b`, 0.5 each. The
text has two pairs, each scored `-ln(0.5)`, so the loss is
0.6931.

## How real LLMs differ

Same formula, called cross-entropy loss. It is measured on text
held back from training, and it drives the training itself:
gradient descent changes the weights to lower it.
