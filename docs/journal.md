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

```mermaid
flowchart TD
    raw([Raw data]):::data --> clean[Data cleaning]:::step
    subgraph pre [Data preprocessing]
        clean --> norm[Text normalization]:::step
    end
    norm --> corpus([Training corpus]):::data

    subgraph tok [Tokenizer]
        toktrain[Tokenizer training]:::step
        encode["Tokenization (encode)"]:::step
        detok["Detokenization (decode)"]:::step
    end
    corpus --> toktrain --> vocab([Vocabulary]):::data
    corpus --> encode
    vocab --> encode --> ids([Token IDs]):::data

    ids --> train[Training]:::step --> model(["Model (parameters)"]):::data
    model --> infer["Inference (generation)"]:::step
    infer --> genids([Generated token IDs]):::data --> detok
    vocab -.-> detok --> gentext([Generated text]):::data

    classDef data fill:#ffec99,stroke:#1e1e1e,color:#1e1e1e
    classDef step fill:#a5d8ff,stroke:#1e1e1e,color:#1e1e1e
```

Yellow, rounded boxes are data; blue boxes are steps. The names
are the standard industry terms; this project's own names map to
them like this:

| Standard term | Here |
| --- | --- |
| Raw data | the downloaded `book.txt` |
| Data cleaning | by hand: encoding, site boilerplate |
| Text normalization | `normalize` command |
| Training corpus | `book.normalized.txt` |
| Tokenizer training | building the vocabulary (`Vocabulary`) |
| Tokenization, detokenization | `CharTokenizer` encode and decode |
| Token IDs | an `int[]` |
| Training | `bigram-train` command |
| Model (parameters) | the count table, `book.bigram.tsv` |
| Inference | `bigram-generate` command |

One trap in the vocabulary: "decoding" is also used for the way
the next token is picked during inference (greedy decoding,
sampling), so turning ids back into text is called
detokenization here.

Each blue box is a step you can run, and each step leaves a file
or an output you can look at. Nothing is hidden inside a library:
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

## 6. The first model: count what follows what

**Idea.** A *language model* answers one question: given the text
so far, how likely is each token to come next? The answer is a
*probability distribution* — one number per vocabulary token, all
adding up to 1.

The simplest model looks at only the current token and ignores
everything before it. It is called a *bigram* model, because it
works with pairs: (current token, next token).

**Why.** It needs no mathematics beyond counting, yet it is a
complete language model: it trains, it predicts, it generates.
Every later model is this one with a better way of producing the
distribution.

**Here.** "Training" is counting. Walk through the corpus and
tally every pair. On the tiny corpus `мама мыла раму`, the letter
`м` occurs four times, followed by:

```text
а  twice     ->  2 / 4 = 0.50
ы  once      ->  1 / 4 = 0.25
у  once      ->  1 / 4 = 0.25
```

Divide each count by the row total and the counts become
probabilities: after `м`, the model says `а` with 50%. The whole
model is one table — a row per current token, a column per next
token ([`BigramModel.cs`](../llm/LearningLlm/BigramModel.cs)).

The step writes that table to a text file you can open in any
editor or spreadsheet
([`BigramTrainStep.cs`](../llm/LearningLlm/BigramTrainStep.cs)):

```text
dotnet run --project llm/LearningLlm -- bigram-train llm/data/sample.normalized.txt
```

On the sample corpus, after a space the most likely letters are
`в` 0.106, `с` 0.092, `н` 0.078; after a full stop only two
things ever follow — a space (0.63) or a new line (0.37). Of the
1,600 possible pairs, only 367 ever occur. That is the model
having learned something: most letter pairs are not Russian.

**Real LLMs.** The same output — a distribution over the next
token — but computed by a neural network from thousands of
previous tokens, not looked up from one.

## 7. How good is the model? The loss

**Idea.** The *loss* is one number that says how surprised the
model is by real text. Lower is better.

**Why.** Without a number there is no way to say that one model
is better than another, and later no way to train: training is
nothing but changing the model to push this number down.

**Here.** Go through the corpus; at each position look up the
probability the model gave to the token that really came next;
take `-ln` of it; average. A confident, correct model gets
numbers near 0; a model that gave the true token a low
probability gets a large one. This is the *negative
log-likelihood*, measured in nats.

The number has a meaning once you undo the logarithm:

| Model | Loss | Same as choosing among |
| --- | --- | --- |
| Blind guess, sample (40 tokens) | ln 40 = 3.69 | 40 tokens |
| Bigram, sample corpus | 2.25 | about 9.5 tokens |
| Blind guess, book (42 tokens) | ln 42 = 3.74 | 42 tokens |
| Bigram, book | 2.46 | about 11.7 tokens |

So knowing just one previous letter narrows 42 choices to about
12. This is the baseline every later model has to beat.

**Real LLMs.** The same loss, under the name *cross-entropy*.

## 8. Generate text

**Idea.** Start with a token. Ask the model for the distribution
of the next one, pick a token from it, append, repeat.

**Why.** This loop is all "text generation" ever is — in this
project and in the largest LLM.

**Here.** How the token is picked decides the character of the
output ([`Sampler.cs`](../llm/LearningLlm/Sampler.cs)):

- **Deterministic (greedy):** always take the most likely token.
  The same start always gives the same text — and with a bigram
  model it falls into a loop almost at once:
  `сто в в в в в в в …`
- **Stochastic (sampling):** roll dice weighted by the
  probabilities. `а` after `м` comes up half the time, not every
  time. Each run differs — unless the random generator gets a
  fixed *seed*, which makes a run repeatable.

*Temperature* reshapes the distribution before the dice are
rolled: each probability is raised to the power `1/T` and the
row is rescaled to sum to 1. For the `м` row above:

```text
T = 0.5 (sharper):   а 0.67   ы 0.17   у 0.17
T = 1.0 (as is):     а 0.50   ы 0.25   у 0.25
T = 2.0 (flatter):   а 0.41   ы 0.29   у 0.29
```

Low temperature plays it safe and approaches greedy; high
temperature takes risks and approaches a blind guess. Generated
from the sample corpus, same seed
([`BigramGenerateStep.cs`](../llm/LearningLlm/BigramGenerateStep.cs)):

```text
dotnet run --project llm/LearningLlm -- bigram-generate llm/data/sample.bigram.tsv --start с --temperature 0.5

T = 0.5:  ста на пи пе ма за сто вери песто в но нона в по жу.
T = 1.5:  ста м жни сибовего спи вори печкл. внц, сти а ста, зи
```

It looks like Russian from a distance — plausible letter pairs,
word lengths, a full stop followed by a space — and means
nothing. The model only ever sees one letter back; it cannot
know it is in the middle of a word.

**Real LLMs.** The same loop and the same temperature knob. The
only difference is how much of the text behind it the model can
see.

## What comes next

The bigram model is a lookup table, and a table cannot grow: to
look two letters back it needs 42 × 42 rows, three letters back
74,088. The way out is to *compute* the distribution instead of
storing it — a neural network. That needs machinery first:
a tensor type ([task-0003](tasks/task-0003.md)), then automatic
gradients ([task-0004](tasks/task-0004.md)).
