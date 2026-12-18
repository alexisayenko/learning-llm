# Tokenizer

The converter between text and [token](token.md) ids, in both
directions.

## What it is

A tokenizer has two operations:

- **encode** — text in, sequence of token ids out;
- **decode** — sequence of token ids in, text out.

It sits at both ends of the model: everything going in is encoded,
everything coming out is decoded. The model itself never touches
text.

Before it can do either, a tokenizer is *trained*: one pass over
the corpus decides which tokens exist and gives each an id. The
result is the [vocabulary](vocabulary.md). Training happens once;
encoding and decoding then only use the finished vocabulary.

## Why an LLM needs it

Without it there is no way to feed text to arithmetic or to read
the answer. It also fixes what a token *is*, so the tokenizer and
the [vocabulary](vocabulary.md) must be the same at training time
and at generation time — ids mean nothing otherwise.

## In this project

[`CharTokenizer`](../../../llm/LearningLlm/CharTokenizer.cs) is
character-level: `Encode` looks up each character's id in the
vocabulary, `Decode` looks up each id's character. Introduced in
[task-0001](../../tasks/task-0001.md).

- Round trip: `Decode(Encode(text))` returns `text` unchanged for
  any text made of vocabulary characters.
- No "unknown" token: a character or an id outside the vocabulary
  throws an error naming the offender and its position.
- Training and use are separate commands. `tokenizer-train`
  ([`TokenizerTrainStep`](../../../llm/LearningLlm/TokenizerTrainStep.cs))
  reads the corpus and writes the vocabulary file
  (`book.vocab.tsv`). `tokenize`
  ([`TokenizeStep`](../../../llm/LearningLlm/TokenizeStep.cs))
  loads that file and encodes the corpus with it; `--vocab` names
  a different file.
- Training is trivial here — collect the distinct characters —
  because a token is fixed to be one character. There is nothing
  else to learn.

## Example

With the vocabulary `а`=0, `м`=1: `Encode("мама")` gives
`[1, 0, 1, 0]`, and `Decode([1, 0, 1, 0])` gives `мама`.
`Encode("папа")` throws — `п` is not in the vocabulary.

## How real LLMs differ

Real tokenizers are trained: BPE and its relatives learn from the
corpus which character runs to merge into one token. They work on
bytes, so no input is ever "unknown". Planned here in
[task-0009](../../tasks/task-0009.md).
