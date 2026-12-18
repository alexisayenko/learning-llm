# Vocabulary

The fixed set of all [tokens](token.md) a model knows, each with
its own integer id.

## What it is

A two-way table: token to id, id to token. Its size is the number
of distinct tokens. The vocabulary is built once, from the
[corpus](text-corpus.md), and then frozen — the model can neither
read nor produce anything outside it.

Building it and using it are two separate things. Building is
called *tokenizer training* and happens once per corpus. Using it
— turning text into ids and back — happens every time text goes
into or comes out of the model, always with the same table.

## Why an LLM needs it

The vocabulary size sets the shape of the model: at every step the
model outputs one score per vocabulary entry and the next token is
picked from those scores. A bigger vocabulary means more to learn
and fewer examples of each token in the same corpus.

## In this project

[`Vocabulary`](../../../llm/LearningLlm/Vocabulary.cs) takes the
distinct characters of the corpus, sorts them ordinally (by
character code) and uses the position as the id. Introduced in
[task-0001](../../tasks/task-0001.md).

The vocabulary is a file on disk. The `tokenizer-train` command
([`TokenizerTrainStep`](../../../llm/LearningLlm/TokenizerTrainStep.cs))
builds it from a normalized text corpus and writes it next to the
corpus (`book.normalized.txt` to `book.vocab.tsv`). The
`tokenize` and `bigram-train` commands load that file
([`VocabularyFile`](../../../llm/LearningLlm/VocabularyFile.cs))
and never build a vocabulary themselves; without the file they
stop and say to run `tokenizer-train` first.

- The file is a tab-separated table with the header `id`, `token`
  and one line per token. A newline token is written as `\n`, a
  tab as `\t`, a backslash as `\`; a space is written as itself.
- When loading, the id is the position of the line. A token
  listed twice, a wrong id or a broken line is an error.
- The vocabulary of the sample corpus is committed:
  [`sample.vocab.tsv`](../../../llm/data/sample.vocab.tsv),
  40 tokens.
- Ids are stable: the same set of characters always gives the same
  ids, whatever order they appear in the text.
- The size depends entirely on the text. The local Russian corpus
  has 116 distinct characters raw: 59 Cyrillic letters
  (33 lowercase, 26 uppercase), 29 Latin letters, 6 digits,
  19 punctuation marks and 3 whitespace characters.
- After [text normalization](text-normalization.md) the size is at
  most 42.

## Example

The text `мама мыла раму` has 7 distinct characters. Sorted:
space=0, `а`=1, `л`=2, `м`=3, `р`=4, `у`=5, `ы`=6. As a
vocabulary file (`<TAB>` stands for a tab character and `<SPACE>` for
a space):

```text
id<TAB>token
0<TAB><SPACE>
1<TAB>а
2<TAB>л
3<TAB>м
4<TAB>р
5<TAB>у
6<TAB>ы
```

## How real LLMs differ

Real vocabularies hold roughly 50-100k subword tokens, learned
from the corpus by the tokenizer's training, plus special tokens
(end of text, padding) that stand for no text at all.
