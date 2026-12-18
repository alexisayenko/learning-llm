# Token

The smallest unit of text a model works with, represented as an
integer id.

## What it is

A model does arithmetic, so it cannot take letters as input. Text
is cut into pieces — tokens — and each distinct piece gets a number.
The model reads a sequence of numbers and predicts the next number;
the number is turned back into text at the end.

What counts as one piece is a design choice: a character, a word,
or a fragment of a word. The choice sets the trade-off between a
small [vocabulary](vocabulary.md) with long sequences and a large
vocabulary with short ones.

## Why an LLM needs it

"Predict the next token" is the whole job of a language model. The
token is the unit of input, the unit of output and the unit in
which context length is counted.

## In this project

A token is one character — precisely, one UTF-16 `char`. Its id is
the character's position in the [vocabulary](vocabulary.md). The
cutting and the id lookup are done by the
[tokenizer](tokenizer.md),
[`CharTokenizer`](../../../llm/LearningLlm/CharTokenizer.cs).
Introduced in [task-0001](../../tasks/task-0001.md).

Because the unit is a UTF-16 `char` and not a Unicode code point, a
character outside the Basic Multilingual Plane (most emoji) counts
as two tokens.

## Example

`море` is 4 tokens: `м`, `о`, `р`, `е`. A space, a newline and a
comma are tokens too.

## How real LLMs differ

Real LLMs use subword tokens: frequent words are one token, rare
words split into several fragments. Sequences get several times
shorter. Planned here as BPE in
[task-0009](../../tasks/task-0009.md).
