# Language model

A program that, given some text so far, says how likely each
[token](token.md) is to come next.

## What it is

A language model answers one question over and over: "what comes
next?" Its answer is not a single token but a
[probability distribution](probability-distribution.md) over the
whole [vocabulary](vocabulary.md) — a number per token, saying how
likely that token is to follow.

Everything else is built on that one answer:

- **Training** — look at a [corpus](text-corpus.md) and adjust the
  model until its predictions fit the text.
- **Inference** — ask the trained model for a prediction. Nothing
  is learned at this stage.
- **Generation** — pick a token from the prediction
  ([sampling](sampling.md)), append it, ask again. Repeating this
  writes text one token at a time.

## Why an LLM needs it

An LLM *is* a language model — the first "L" is for "large".
Chatting, translating and summarizing are all the same loop:
predict the next token, pick one, repeat.

## In this project

The first language model here is the
[bigram model](bigram-model.md)
([`BigramModel`](../../../llm/LearningLlm/BigramModel.cs)): it
predicts the next token from the current one alone. Introduced in
[task-0002](../../tasks/task-0002.md). Its
[loss](loss.md) is the baseline every later model has to beat.
The [n-gram](n-gram.md) model
([`NgramModel`](../../../llm/LearningLlm/NgramModel.cs),
[task-0011](../../tasks/task-0011.md)) widens the context to the
previous `n - 1` tokens.

## Language model, LLM, SLM

"Language model" says nothing about size or neural networks, so
a table of counts qualifies: ours is a *statistical* (n-gram)
language model. An *LLM* is a large neural language model — a
transformer with billions of parameters; an *SLM* is a small
neural one. Ours is neither until it becomes neural
([task-0005](../../tasks/task-0005.md)).

## Example

After `маяк` a good Russian model gives a high probability to a
space or to `а` (`маяка`), and almost none to `ъ`.

## How real LLMs differ

Same question, far more context: a real LLM looks at thousands of
previous tokens instead of one, and computes the answer with a
neural network of billions of learned numbers instead of a table
of counts.
