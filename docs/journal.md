# How we build an LLM from scratch

A conspect: teaching notes that walk through building a small
language model by hand, one step at a time. Read it top to bottom.
Each chapter gives the idea, why it is needed, how this project
does it (with the code to open), and how real LLMs differ.

Deeper notes on single terms live in
[`product/concepts/`](product/concepts/); what exactly was changed
and when is in the git history and the
[task files](tasks/C1.md), not here.

## The big picture

A language model does one thing: given some text, it predicts
what comes next. Generate text by asking again and again — predict
a piece, append it, predict the next.

Everything else is preparation for that prediction, or a better
way of making it. The road:

```text
raw text -> clean -> normalize -> vocabulary -> token ids
         -> train a model -> generate text
```

Each arrow is a step you can run, and each step leaves a file or
an output you can look at. Nothing is hidden inside a library:
the project uses C# with no machine-learning packages, so every
mechanism is in plain code.

## 1. Get a text corpus

**Idea.** A *corpus* is the text the model learns from. The model
knows nothing about language except what this text shows it.

**Why.** No rules of grammar are programmed in. All the model
ever does is pick up regularities — which piece tends to follow
which — and those come only from the corpus.

**Here.** One Russian book, about 135,000 characters, saved as a
plain text file. It stays on the local disk under
`llm/data/local/` and is not part of the repository; a short
self-written sample, [`sample.txt`](../llm/data/sample.txt),
stands in for it.

**Real LLMs.** Trillions of characters from books, websites and
code. The idea is the same; only the size differs.

## 2. Clean the text

**Idea.** Raw files carry things that are not the text: a legacy
encoding, download-site notices, links.

**Why.** The model learns whatever it is given. Leave a site
banner in, and it becomes part of "the language".

**Here.** Done by hand, once: the file was converted from
Windows-1251 to UTF-8, and the notices at the start and end were
cut.

**Real LLMs.** Cleaning is a large pipeline of its own:
deduplication, removing markup, filtering low-quality pages.

## 3. Normalize

**Idea.** Rewrite the text into a smaller, more regular alphabet
before the model sees it.

**Why.** Fewer distinct symbols means more examples of each one.
`М` and `м` are different symbols to a program; fold them
together and every `м` in the book teaches the same thing. With
a small corpus and small models, that matters.

**Here.** The rules, applied by
[`TextNormalizer.cs`](../llm/LearningLlm/TextNormalizer.cs):

- everything to lower case;
- keep the 33 Russian letters, space, newline and
  `. , ! ? — - "`;
- fold look-alikes (quote styles, dashes, non-breaking space);
- drop the rest — Latin letters, digits, brackets;
- collapse repeated spaces and blank lines.

The cost is real: case, numbers and foreign words are gone, and
the model can never produce them. The choice and its alternatives
are recorded in
[ADR-0001](tech/decisions.md#adr-0001--cyrillic-only-case-insensitive-text).

Normalization is its own step that writes a file, so you can open
the result and read exactly what the model will read
([`NormalizeStep.cs`](../llm/LearningLlm/NormalizeStep.cs)):

```text
dotnet run --project llm/LearningLlm -- normalize llm/data/sample.txt
```

`book.txt` becomes `book.normalized.txt` — the *normalized text
corpus*. For the book: 134,844 characters in, 134,555 out.

**Real LLMs.** Almost no normalization. They keep case, digits
and every script, because they have enough data to learn them.

## 4. Tokens and the vocabulary

**Idea.** A model computes with numbers, not letters. So the text
is cut into pieces called *tokens*, and every distinct token gets
a number. The list of all distinct tokens is the *vocabulary*.

**Why.** The vocabulary is the model's whole world: it can read
and write these pieces and nothing else. Its size decides the
size of everything built later.

**Here.** The simplest possible choice: one token is one
character. The vocabulary is then just the distinct characters of
the corpus, sorted, numbered from 0
([`Vocabulary.cs`](../llm/LearningLlm/Vocabulary.cs)).

A worked example. Take a tiny corpus of one line:

```text
мама мыла раму
```

Cut it into pieces — one character each, 14 pieces:

```text
м а м а _ м ы л а _ р а м у        (_ is the space)
```

Collect the distinct pieces, sort them, number them. That is the
vocabulary, 7 tokens:

```text
_ = 0   а = 1   л = 2   м = 3   р = 4   у = 5   ы = 6
```

Replace every piece with its number, and the text becomes:

```text
3 1 3 1 0 3 6 2 1 0 4 1 3 5
```

The numbers are only labels, handed out one after another:

- **Any numbering works.** Shuffle the ids and the model learns
  exactly the same, as long as encoding and decoding use the
  same table.
- **No arithmetic meaning.** `м = 3` is not "bigger" than
  `а = 1`, and ids 3 and 4 are not "similar".
- **Why sorted, then?** Only so that the same text always gives
  the same table. With a bigger corpus the same letter gets a
  different number.

Meaning comes later: each id will get an *embedding* — a learned
list of numbers — and those do carry meaning
([task-0005](tasks/task-0005.md)).

That also explains the sizes seen on the real book:

- the raw book has **116** distinct characters — 59 Cyrillic
  letters, 29 Latin letters, 6 digits, 19 punctuation marks,
  3 kinds of whitespace;
- the normalized book has **42** — 33 letters, space, newline
  and 7 punctuation marks.

A different text gives a different vocabulary; nothing about 42
is special.

**Real LLMs.** Tokens are *subword* pieces — common words whole,
rare words in parts — from a vocabulary of roughly 50,000 to
100,000. We build that later with byte-pair encoding
([task-0009](tasks/task-0009.md)).

## 5. Encode and decode

**Idea.** *Encoding* replaces each token with its number;
*decoding* turns numbers back into text. The component doing
both is the *tokenizer*.

**Why.** Token ids are what the model trains on and what it
outputs. Decoding is how its output becomes readable again.

**Here.** With character tokens, encoding is a lookup per
character ([`CharTokenizer.cs`](../llm/LearningLlm/CharTokenizer.cs)).
For example, `море` becomes four ids, one per letter, and
decoding those four ids gives `море` back. Encoding then decoding
must always return the original text — the run checks this for
the whole corpus:

```text
dotnet run --project llm/LearningLlm -- tokenize
```

It prints the corpus size, the vocabulary and a sample round
trip ([`TokenizeStep.cs`](../llm/LearningLlm/TokenizeStep.cs)).

**Real LLMs.** The same two operations, with a subword
vocabulary: `море` might be one or two tokens instead of four.

## What comes next

The corpus is now a long list of numbers between 0 and 41. The
next step builds the first model on top of it: count which token
follows which, and use the counts to generate text
([task-0002](tasks/task-0002.md)).
