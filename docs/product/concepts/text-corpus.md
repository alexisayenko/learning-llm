# Text corpus

The body of text a language model learns from — its only source of
knowledge about the language.

## What it is

A corpus is just text: one long string. A model never sees rules of
grammar or a dictionary; it sees the corpus and picks up whatever
patterns repeat in it. So the corpus decides what the model can
know: the language, the style, the words, even the punctuation
habits. What is not in the corpus does not exist for the model.

## Why an LLM needs it

Training means "predict what comes next, check against the real
text, adjust". The real text is the corpus. More text gives more
examples of each pattern; cleaner text gives fewer patterns to
learn.

## In this project

[`Corpus`](../../../llm/LearningLlm/Corpus.cs) reads one UTF-8
plain-text file into memory as a single string and exposes its
length in characters. Introduced in
[task-0001](../../tasks/task-0001.md).

- Two files, two steps. The **raw source** is the text as it was
  found. The **normalized text corpus** is what the `normalize`
  command writes from it after
  [text normalization](text-normalization.md), as a separate file
  (`book.txt` to `book.normalized.txt`). The model only ever sees
  the second one.
- The `tokenizer-train` and `tokenize` commands read a normalized
  text corpus as is: the first builds the
  [vocabulary](vocabulary.md) file from it, the second encodes it
  with the [tokenizer](tokenizer.md). The corpus path is the
  argument after the command. The repo carries a small
  placeholder, `llm/data/sample.normalized.txt`, generated from
  the raw `llm/data/sample.txt`.
- The working corpus is a Russian text of about 135k characters.
  Both its raw and normalized files are kept local and
  gitignored — they are not part of the repo.

## Example

A corpus of the single line `мама мыла раму` is 14 characters
long. A model trained on it could only ever produce those letters
and the space.

## How real LLMs differ

Real corpora are terabytes of text from many sources (web, books,
code), deduplicated and filtered, and too large to hold in memory —
they are streamed in shards. Ours is one small file.
