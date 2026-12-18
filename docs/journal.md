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
| Raw data | the downloaded `book.txt` (sample: [`sample.txt`](../llm/data/sample.txt)) |
| Data cleaning | by hand: encoding, site boilerplate |
| Text normalization | `normalize` command ([`NormalizeStep.cs`](../llm/LearningLlm/NormalizeStep.cs)) |
| Training corpus | `book.normalized.txt` (sample: [`sample.normalized.txt`](../llm/data/sample.normalized.txt)) |
| Tokenizer training | `tokenizer-train` command ([`TokenizerTrainStep.cs`](../llm/LearningLlm/TokenizerTrainStep.cs)) |
| Vocabulary | `book.vocab.tsv` (sample: [`sample.vocab.tsv`](../llm/data/sample.vocab.tsv)) |
| Tokenization | `tokenize` command ([`TokenizeStep.cs`](../llm/LearningLlm/TokenizeStep.cs)), encode in [`CharTokenizer.cs`](../llm/LearningLlm/CharTokenizer.cs) |
| Detokenization | decode in [`CharTokenizer.cs`](../llm/LearningLlm/CharTokenizer.cs) |
| Token IDs | an `int[]` in memory, printed by `tokenize` |
| Training | `bigram-train` command ([`BigramTrainStep.cs`](../llm/LearningLlm/BigramTrainStep.cs)); `ngram-train` command ([`NgramTrainStep.cs`](../llm/LearningLlm/NgramTrainStep.cs)) |
| Model (parameters) | the counts: `book.bigram.tsv` (sample: [`sample.bigram.tsv`](../llm/data/sample.bigram.tsv)); `book.<n>gram.tsv` (sample: [`sample.3gram.tsv`](../llm/data/sample.3gram.tsv)) |
| Inference | `bigram-generate` command ([`BigramGenerateStep.cs`](../llm/LearningLlm/BigramGenerateStep.cs)); `ngram-generate` command ([`NgramGenerateStep.cs`](../llm/LearningLlm/NgramGenerateStep.cs)) |

One trap in the vocabulary: "decoding" is also used for the way
the next token is picked during inference (greedy decoding,
sampling), so turning ids back into text is called
detokenization here.

Each blue box is a step you can run, and each step leaves a file
or an output you can look at. Nothing is hidden inside a library:
the project uses C# with no machine-learning packages, so every
mechanism is in plain code.

## Part 1. Text and statistics

Chapters 1 to 9 build models that count: they turn text into
tokens, count what follows what, and predict from those counts.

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
stands in for it. Every file a later step makes from the sample
is in the repository next to it, so each chapter can point at a
file to open. Loading a file into memory is a few lines
([`Corpus.cs`](../llm/LearningLlm/Corpus.cs)).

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
corpus*. For the sample,
[`sample.txt`](../llm/data/sample.txt) becomes
[`sample.normalized.txt`](../llm/data/sample.normalized.txt);
open the two side by side. For the book: 134,844 characters in,
134,555 out.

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

Building the vocabulary is a step of its own. The standard name
for it is *tokenizer training*: the tokenizer "learns" from the
corpus which tokens exist. The step reads the corpus and writes
the vocabulary to a file you can open.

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

Written to disk, that table is the *vocabulary file* — one line
per token, the id and the token separated by a tab, 7 lines under
a header:

```text
id  token
0   _
1   а
2   л
3   м
4   р
5   у
6   ы
```

In the real file the space token is a real space, so line `0`
looks empty after the tab. A newline token is written as `\n` so
that it stays on one line
([`VocabularyFile.cs`](../llm/LearningLlm/VocabularyFile.cs),
[`Escape.cs`](../llm/LearningLlm/Escape.cs)).

The command that does all of this
([`TokenizerTrainStep.cs`](../llm/LearningLlm/TokenizerTrainStep.cs)):

```text
dotnet run --project llm/LearningLlm -- tokenizer-train llm/data/sample.normalized.txt
```

`book.normalized.txt` gives `book.vocab.tsv`. For the sample,
[`sample.normalized.txt`](../llm/data/sample.normalized.txt)
gives [`sample.vocab.tsv`](../llm/data/sample.vocab.tsv), 40
tokens. Every later step reads this file instead of looking at
the corpus again: tokenization (chapter 5) and model training
(chapter 6) take their ids from it, so they always agree on which
number means which token.

Replace every piece with its number, and the text becomes:

```text
3 1 3 1 0 3 6 2 1 0 4 1 3 5
```

The numbers are only labels, handed out one after another:

- **Any numbering works.** Shuffle the lines of the vocabulary
  file and the model learns exactly the same, as long as encoding
  and decoding use the same file.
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
decoding those four ids gives `море` back.

Tokenization takes two inputs: the corpus and the vocabulary
file from chapter 4. It builds nothing itself — it loads
`book.vocab.tsv` and looks every character up in it
([`TokenizeStep.cs`](../llm/LearningLlm/TokenizeStep.cs)):

```text
dotnet run --project llm/LearningLlm -- tokenize llm/data/sample.normalized.txt
```

Here it reads
[`sample.normalized.txt`](../llm/data/sample.normalized.txt) and
[`sample.vocab.tsv`](../llm/data/sample.vocab.tsv); `--vocab`
names another vocabulary file. It prints the corpus size, the
vocabulary and a sample round trip. Encoding then decoding must
always return the original text — the run checks this for the
whole corpus.

Two things can go wrong, and both stop the run with a message:
the vocabulary file does not exist yet (run `tokenizer-train`
first), or the corpus holds a character that is not in the
vocabulary. There is no "unknown" token to fall back on.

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

**In plain words.** Training, in its simplest form, is counting
how often each combination occurs in the text. The result reads
like a tally: `аа` appears 20 times, `аб` appears 12 times, and
so on. With pairs this is a *bigram* model (bi = two). One token
here is one character — a letter, but also a space or a
punctuation mark.

This counting *is* training, or learning. The counts are the
model's parameters, and they are obtained in one pass with an
exact answer — formally *maximum-likelihood estimation*: the
counts that make the corpus most probable. A neural network
cannot be solved in one pass, so from
[task-0005](tasks/task-0005.md) training becomes a loop: guess,
measure the loss, nudge the parameters, repeat (*gradient
descent*). Same goal, different way of getting there.

**Here.** "Training" is counting. Walk through the corpus and
tally every pair.

The walk goes over the corpus text, not over the vocabulary.
Slide a window two tokens wide along the text, one step at a
time; each position shows one pair of neighbours, and that pair's
count goes up by 1. The 14 tokens of `мама мыла раму` give 13
pairs:

```text
ма ам ма а_ _м мы ыл ла а_ _р ра ам му        (_ is the space)

ма = 2   ам = 2   а_ = 2   every other pair seen = 1
```

The counts live in a table with one cell for every possible
combination: a row per current token, a column per next token.
For this tiny vocabulary that is 7 × 7 = 49 cells; for the book,
42 × 42 = 1,764. Every cell starts at 0 and the walk fills them
in. A pair that never occurs keeps its 0 — in the book only 873
cells ever get a count.

The whole of training is one loop over the token ids (`Train` in
[`BigramModel.cs`](../llm/LearningLlm/BigramModel.cs)):

```csharp
for (var i = 0; i + 1 < tokens.Length; i++)
    counts[tokens[i], tokens[i + 1]]++;
```

Take one row of that table. In `мама мыла раму` the letter `м`
occurs four times, followed by:

```text
а  twice     ->  2 / 4 = 0.50
ы  once      ->  1 / 4 = 0.25
у  once      ->  1 / 4 = 0.25
```

Divide each count by the row total and the counts become
probabilities: after `м`, the model says `а` with 50%. The whole
model is that one table of counts
([`BigramModel.cs`](../llm/LearningLlm/BigramModel.cs)).

The step reads the corpus and the vocabulary file, turns the
corpus into token ids, counts, and writes the table to a text
file you can open in any editor or spreadsheet
([`BigramTrainStep.cs`](../llm/LearningLlm/BigramTrainStep.cs),
[`BigramModelFile.cs`](../llm/LearningLlm/BigramModelFile.cs)):

```text
dotnet run --project llm/LearningLlm -- bigram-train llm/data/sample.normalized.txt
```

The result for the sample is
[`sample.bigram.tsv`](../llm/data/sample.bigram.tsv). Its rows
and columns are in the order of
[`sample.vocab.tsv`](../llm/data/sample.vocab.tsv): row 3 is the
token with id 3. The header row repeats the tokens, so the model
file can be used on its own.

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
take `-ln` of it; average
(`AverageNegativeLogLikelihood` in
[`BigramModel.cs`](../llm/LearningLlm/BigramModel.cs); the
`bigram-train` command prints it). A confident, correct model gets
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
temperature takes risks and approaches a blind guess. Generation
needs only the model file,
[`sample.bigram.tsv`](../llm/data/sample.bigram.tsv): the tokens
in its header row turn the generated ids back into text
([`BigramGenerateStep.cs`](../llm/LearningLlm/BigramGenerateStep.cs),
decode in [`CharTokenizer.cs`](../llm/LearningLlm/CharTokenizer.cs)).
Generated from the sample corpus, same seed:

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

## 9. Look further back: n-grams

**Idea.** A bigram model sees one token back. An *n-gram* model
sees `n - 1` tokens back: the *context* is the previous `n - 1`
tokens, and the model counts which token follows each context.
`n = 2` is the bigram model again; `n = 1` has no context at all
and only knows how common each token is.

**Why.** One letter is too little to know where in a word you
are. More context gives better text — up to a point. Finding that
point, and seeing what goes wrong past it, is the reason neural
networks exist.

**Here.** Training is still counting; only the window is wider.
For `n = 3` slide a window three tokens wide along the text: the
first two are the context, the third is what came next. The 14
tokens of `мама мыла раму` give 12 such steps:

```text
ма -> м    ам -> а    ма -> _    а_ -> м    _м -> ы    мы -> л
ыл -> а    ла -> _    а_ -> р    _р -> а    ра -> м    ам -> у
                                               (_ is the space)
```

The bigram model knew only that after `м` comes `а`, `ы` or `у`.
The trigram model knows more: after `мы` comes `л`, always; after
`ам` comes `а` or `у`, half and half.

The step takes the same two inputs as `bigram-train`, plus `n`
([`NgramTrainStep.cs`](../llm/LearningLlm/NgramTrainStep.cs),
[`NgramModel.cs`](../llm/LearningLlm/NgramModel.cs)):

```text
dotnet run --project llm/LearningLlm -- ngram-train llm/data/sample.normalized.txt --n 3
```

Each `n` gets its own model file — `book.2gram.tsv`,
`book.3gram.tsv`, `book.5gram.tsv` — so they can be opened and
compared side by side. For the sample:
[`sample.2gram.tsv`](../llm/data/sample.2gram.tsv),
[`sample.3gram.tsv`](../llm/data/sample.3gram.tsv),
[`sample.5gram.tsv`](../llm/data/sample.5gram.tsv).

These files are *sparse*: one line per (context, next token) pair
that actually occurs, with its count. The bigram file of
chapter 6, [`sample.bigram.tsv`](../llm/data/sample.bigram.tsv),
is a full table with a cell for every pair, zeros included. A
full table stops being possible very soon, as shown below. Four
lines of the sample's 3-gram file (context, next, count):

```text
мо    й    1
мо    л    1
мо    р    1
мо    т    2
```

After `мо` the sample continues with `й`, `л`, `р` or `т`
(`смотрителя` twice). Above these lines the file has a short
header — `n`, the smoothing constant and the vocabulary — so the
file is all that generation needs
([`NgramModelFile.cs`](../llm/LearningLlm/NgramModelFile.cs)).
The lines are sorted by context read backwards, last token first,
so contexts that end the same way are neighbours.

### A common mix-up: token size vs n

`n` is **not** the size of a token. It is the number of tokens
counted together. These are two separate knobs:

| Knob | What it is | Set by |
| --- | --- | --- |
| Token | the unit the text is cut into: a character, a subword, a word | the tokenizer |
| n | how many tokens in a row are counted together | the model |

Two examples on the same phrase:

- **Character tokens, n = 3 (trigram):** `мам`, `ама`, `ма_` —
  three tokens each; the first two are the context, the third is
  predicted.
- **Word tokens, n = 2 (bigram):** `мама мыла`, `мыла раму` —
  still a bigram, though each token is a whole word.

So a trigram of characters and a bigram of two-character tokens
are different models, even if both span a few letters.

### What each n does

Measured on the book (42 tokens). A full table for `n` needs
`42^n` cells.

| n | Full table | What happens |
| --- | --- | --- |
| 2–3 | 1,764 and 74,088 cells — still fits | Real generalization: most contexts occur many times, so the counts are statistics about the language. |
| 4–5 | 3.1 million and about 130 million cells — must be sparse | The best-looking text a book this size can give: whole words, plausible word endings. |
| 6–8 | billions of cells and up | Almost every context occurs exactly once. The model has one continuation to offer — the one from the book — and replays it. |
| 12 and beyond | — | Nothing new: pure copying. |

The table explodes, but the data does not. At `n = 5` there are
130,691,232 possible 5-grams, and the book contains 62,262 of
them. That is why only what occurs is stored.

### The real limit on n is the corpus

Nothing in the code caps `n`; it can be raised all the way to the
number of training tokens. The corpus sets the limit:

- A text of `T` tokens contains exactly `T - n + 1` windows of
  length `n`. So the number of distinct contexts can never exceed
  the number of tokens — 134,555 for the whole book, 121,100 for
  the part used for counting — however large `42^(n-1)` gets.
- At `n = 20` there are 6.9 × 10^30 possible contexts and 119,597
  seen. At `n = 100`: 5 × 10^160 possible, 121,001 seen — every
  window is its own context.
- At `n = T` there is one window, one context, and nothing left
  to predict.

So "the largest n" is the corpus size, and the useful `n` is far
below it. A very large `n` is only slow: `n = 100` on the book
takes a few seconds, `n = 1000` half a minute, and the command
prints a warning.

### Token size and the largest n together

The two knobs — how big a token is, and how many tokens are
counted together — trade off against each other. The largest
possible `n` is the number of tokens in the corpus, and bigger
tokens mean fewer of them:

```text
largest n = number of tokens ≈ corpus length / token size
```

For the book (approximate beyond the first row):

| Token | Tokens in the book | Largest n |
| --- | ---: | ---: |
| One character | 134,555 | 134,555 |
| About four characters (a subword) | about 34,000 | about 34,000 |
| A word | about 22,000 | about 22,000 |
| The whole book | 1 | 1 |

Both extremes are useless, and for the same reason — nothing
repeats:

- **Token = the whole book.** One token, seen once. Nothing to
  count.
- **n = the corpus length.** One combination, seen once. Nothing
  to count.

A model learns only from repetition. The useful zone is small
tokens and a small `n`, where the same combination shows up many
times.

### Sparsity, smoothing and backoff

Longer contexts are rarer contexts. This is *sparsity*: the more
precisely you describe the situation, the fewer examples of it
the corpus holds — and sooner or later the model is asked about a
context it never saw at all. Plain counting has no answer: zero
occurrences, division by zero. Two standard repairs, both in
`NextTokenProbabilities` and `LongestSeenContext` of
[`NgramModel.cs`](../llm/LearningLlm/NgramModel.cs):

- **Backoff** — for a context never seen. Drop its oldest token
  and try again, down to the empty context if needed. In
  `мама мыла раму` the context `ум` never occurs; drop `у`, and
  the model answers from every line whose context ends with `м`
  (`ам -> а`, `ам -> у`, `_м -> ы`).
- **Add-k smoothing** — for a context that was seen, but not with
  this next token. Pretend every token followed every context `k`
  more times than it did:

  ```text
  P(next | context) = (count(context, next) + k) / (count(context) + k * V)
  ```

  With `k = 0.01` (the default, `--smoothing`) and the 7-token
  vocabulary of the example: after `ма`, seen twice, `м` gets
  1.01 / 2.07 = 0.488 instead of 0.5, and each token never seen
  there gets 0.01 / 2.07 = 0.005 instead of 0.

Without smoothing (`--smoothing 0`) a single unexpected token in
new text has probability 0, and the loss on that text is
infinite; the command then prints `infinite`.

### Train loss and validation loss

Up to this chapter the loss was measured on the same text the
counts came from. That number can be driven to zero by plain
memorizing, so it cannot tell a good model from a copy of the
book. The fix: hold part of the text back. `ngram-train` counts
on the first 90% (the *training* part) and never looks at the
last 10% (the *validation* part; `--validation` sets the share,
[`TrainValidationSplit.cs`](../llm/LearningLlm/TrainValidationSplit.cs)).
Then it reports the loss on both.

The book: 121,100 training tokens, 13,455 validation tokens,
blind guess ln 42 = 3.74. A token is one character throughout
([ADR-0002](tech/decisions.md#adr-0002--one-token-is-one-character)).

The models were built for n = 1, 2, 3, 4, 5, 6, 8, 12 and 20 —
one file each, `book.1gram.tsv` to `book.20gram.tsv`, kept under
`llm/data/local/`. The values in between (7, 9-11, 13-19) are
left out because nothing new happens between their neighbours.
To check that nothing caps `n`, the command was also run at
n = 100, n = 1,000 and n = 121,100 — the whole training part.

| n | Train loss | Validation loss | Distinct contexts | Seen once | Longest copied run | Same, k = 0 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3.14 | 3.15 | 1 | 0% | 5 | 5 |
| 2 | 2.46 | 2.46 | 42 | 2.4% | 7 | 7 |
| 3 | 1.94 | 2.03 | 859 | 10.4% | 10 | 10 |
| 4 | 1.42 | **1.84** | 5,938 | 21.9% | 14 | 14 |
| 5 | 1.02 | 1.93 | 20,000 | 39.0% | 14 | 14 |
| 6 | 0.74 | 2.06 | 41,355 | 56.6% | 14 | 21 |
| 8 | 0.48 | 2.20 | 78,759 | 79.2% | 18 | 46 |
| 12 | 0.36 | 2.25 | 109,393 | 94.0% | 21 | 86 |
| 20 | 0.34 | 2.27 | 119,597 | 99.1% | 24 | 300 |

"Longest copied run" is the longest stretch of 300 generated
tokens (seed 42, temperature 1) that stands word for word in the
book (`ngram-generate --corpus`,
[`Memorization.cs`](../llm/LearningLlm/Memorization.cs)).

How to read it:

- **Train loss only falls.** More context always fits the
  training text better. Judged by this column alone, `n = 20`
  would be the best model.
- **Validation loss turns back up.** It is best at `n = 4` and
  worse for every larger `n`. From there on the model is not
  learning the language any better; it is learning this one
  text. That is *overfitting*, and the gap between the two
  columns is its measure.
- **"Seen once" explains why.** At `n = 8` four contexts out of
  five occurred a single time. A count of 1 is not a statistic;
  it is a quotation.
- **The last two columns show the quoting.** With `k = 0` the
  model at `n = 20` reproduces the book for all 300 tokens. The
  default `k = 0.01` hides part of this: a context seen once
  keeps 1.01 / 1.42 = 71% for the token it saw and spreads 29%
  over the other 41, so the copy keeps getting knocked off its
  track. The same 71% is why the train loss stops near
  -ln 0.71 = 0.34; with `k = 0` it goes to 0.005.

Without the held-out part none of this would be visible. The
train column says "better and better" all the way down.

### Generated text

From the sample corpus, same seed, each from its own model file
([`NgramGenerateStep.cs`](../llm/LearningLlm/NgramGenerateStep.cs)):

```text
dotnet run --project llm/LearningLlm -- ngram-generate llm/data/sample.3gram.tsv --start с --temperature 0.5 --corpus llm/data/sample.normalized.txt

n = 2:  ста на пи пе ма за ри в пов песто в но
n = 3:  стала записи не добло в не быловно долгорила говерила
n = 5:  ста сорока двум ступени вышло , проверилах.
        чайка, конечно, не видно, не видно, но лампа
        горела, море шумело, и этого бы
```

`n = 2` is letter soup, `n = 3` makes word-shaped pieces, `n = 5`
writes real words — because on a text this small it is mostly
replaying the sample: 88% of its contexts were seen once, and the
longest copied run is 41 tokens out of 120 (6 for `n = 2`, 10 for
`n = 3`). The sample's validation loss says the same: it never
gets below 2.97 for any `n`, while the train loss falls to 0.33.
1,457 tokens are enough to memorize and too few to learn from.

### Where you have met this

Phone keyboards. Classic T9, in the late 1990s, was mostly a
dictionary lookup: a key sequence such as 4663 maps to candidate
words (good, home, gone), ranked by how common each word is. In
language-model terms that is a word-frequency list — a unigram
model, `n = 1`, no context. Later predictive keyboards on
smartphones, around 2010, suggested the next word with word-level
n-gram language models: the idea of this chapter, with words as
tokens instead of characters. Today's phone keyboards use small
neural language models. So T9 is roughly this chapter's `n = 1`
baseline, and the early smartphone keyboard its `n = 3`.

### The wall

A count table keeps every context in its own row, and rows share
nothing. What the model learned about `море` tells it nothing
about `моря`, and a context one letter away from a familiar one
is simply unknown. Longer contexts make this worse, not better:
more rows, fewer examples in each. Backoff and smoothing only
patch the holes.

**Real LLMs.** Thousands of tokens of context — far beyond any
table — and no table at all: a network *computes* the
distribution from the context, so similar contexts give similar
answers, including contexts never seen. The train / validation
split and the watch for overfitting stay exactly as here.

## What exactly is "the model"?

The diagram at the top has two separate yellow boxes: *Model
(parameters)* and *Vocabulary*. The word "model" is used loosely
for several things, so it is worth pinning down.

**Strictly, the model is only the learned part.** Here that is
the counts: [`sample.bigram.tsv`](../llm/data/sample.bigram.tsv),
[`sample.3gram.tsv`](../llm/data/sample.3gram.tsv). In a real LLM
it is billions of numbers called *weights* or *parameters*.

**The tokenizer and its vocabulary are a separate component** —
[`sample.vocab.tsv`](../llm/data/sample.vocab.tsv). But a model
is useless without the exact one it was trained with: the model
speaks only in ids, and id 23 means a letter only through that
file. (This is why the model files here repeat the vocabulary in
their header.)

So in practice a "model" you download is a bundle:

| Piece | Here | Real LLM |
| --- | --- | --- |
| Weights (parameters) | the count lines of `book.3gram.tsv` | billions of numbers, gigabytes |
| Tokenizer files | `book.vocab.tsv` (repeated in the model file's header) | vocabulary and merge rules |
| Config | `n` and the smoothing `k`, in the header | architecture and sizes: layers, context length |

Two things are *not* in the bundle:

- **The training corpus.** The model is what remains after
  training; running it does not need the corpus. `ngram-generate`
  reads only the model file.
- **The generation code** — sampling, temperature, the loop of
  chapter 8. That is the *inference* program, which runs the
  model. The same model file can be run greedily or at any
  temperature.

### Model, language model, LLM or SLM?

| Name | Means | Does ours fit? |
| --- | --- | --- |
| Model | any learned function; correct but vague | yes |
| Language model (LM) | a model that gives probabilities for the next token | yes, fully — the definition says nothing about size or neural networks |
| LLM | a *large*, *neural* language model: a transformer with billions of parameters | no — neither large nor neural |
| SLM | a *small neural* language model: millions to a few billion parameters | no — not neural yet |

The exact standard name for what has been built so far is an
**n-gram language model**; *statistical* or *count-based*
language model are the broader labels for the same family. The
model of chapter 6 is a character-level bigram language model
(`n = 2`); chapter 9 generalizes it to any `n`. The full label:
*a character-level n-gram language model with add-k smoothing and
backoff* —

- *character-level* says what a token is;
- *n-gram* says how much context it sees;
- *add-k smoothing and backoff* say how unseen cases are handled.

The path from here: the n-gram language model becomes a neural
language model in [task-0005](tasks/task-0005.md), and a tiny
transformer language model in [task-0008](tasks/task-0008.md).
That last one is an SLM in the honest sense: a GPT in
architecture, not in size.

## Part 2. Neural networks

From chapter 10 on the models compute instead of count: a formula
with learned parameters replaces the table. Chapter 10 gives the
idea; chapter 11 builds the first, naive training loop; chapter
12 teaches one neuron to step in the right direction.

## 10. From a table to a function

This chapter opens the neural-network part. Nothing in it is
built yet — it gives the idea only, in the words the next
chapters will use.

**Idea.** A *function* is a rule that gives each input exactly
one output. Picture two axes, X and Y, and a straight line drawn
on the plane. Pick any `x`, go up to the line, read off `y`: one
`x`, one `y`. The rule for a line is

```text
y = kx + b
```

where `k` is the *slope* — how steeply the line climbs — and `b`
is where the line crosses the Y axis. With `k = 2` and `b = 1`:
`x = 0` gives `y = 1`, `x = 3` gives `y = 7`.

Two things to get exactly right:

- **A vertical line is not a function.** It has one `x` and many
  `y`, so "the output for this input" has no single answer.
  `y = kx + b` describes every straight line except the vertical
  ones.
- **A function does not need a formula.** Take any set of
  `(x, y)` pairs. It is a function as long as no `x` appears
  twice with different `y`. Then it can always be written as a
  plain lookup table — `x` in the left column, `y` in the right.
  A neat formula that gives the same pairs is not guaranteed.

**Why.** The count table of chapters 6 and 9 is exactly such a
lookup-table function. The input is the context (one token for
the bigram model, `n - 1` tokens for an n-gram); the output is a
probability distribution over the next token. One context, one
distribution.

Its weakness is the wall of chapter 9: a lookup table has an
answer only for the inputs written in it. For a context it never
saw it knows nothing, and rows share nothing with each other. A
formula has no such gap: `y = kx + b` gives an answer for every
`x`, including ones nobody tried before, and nearby inputs give
nearby outputs.

**The step.** A neural network replaces the table with a formula.
The formula is built from many `y = kx + b` pieces, with a simple
bend between them — the subsection below shows why that is
enough. Nobody writes the `k` and `b` values by hand: they start
as random numbers and are found by *training*, which keeps
changing them to push the loss of chapter 7 down.

Those numbers are the *parameters* — "the model" in the strict
sense of the section above, in place of the counts. The industry
names: `k` is a *weight*, `b` is a *bias*.

**Here.** Not built yet. Tensors hold these numbers
([task-0003](tasks/task-0003.md)), autograd finds them
([task-0004](tasks/task-0004.md)), and the MLP language model is
the first such network ([task-0005](tasks/task-0005.md)).

**Real LLMs.** The same thing at scale: one very large formula
with billions of weights and biases, all found by training.

### From one line to any curve

A line is a very simple object. Still, a complicated path can be
drawn as a chain of straight segments joined end to end — a
*polygonal chain*.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#1f77b4, #d62728"}}}}%%
xychart-beta
    title "A smooth curve and a chain of 4 segments"
    x-axis "x" [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8]
    y-axis "y" 0 --> 18
    line [0, 3.75, 7, 9.75, 12, 13.75, 15, 15.75, 16, 15.75, 15, 13.75, 12, 9.75, 7, 3.75, 0]
    line [0, 3, 6, 9, 12, 13, 14, 15, 16, 15, 14, 13, 12, 9, 6, 3, 0]
```

The blue line is the smooth curve; the red line is the chain. The
knots are at `x` = 0, 2, 4, 6 and 8, where the red chain touches
the blue curve.

A *knot* is a point where two neighbouring segments of the chain
meet — the place where the line bends. The two ends of the chain
count as knots too, so a chain of `N` segments has `N + 1` knots:
here 4 segments and 5 knots, at `x` = 0, 2, 4, 6 and 8. "Knot" is
the standard term for piecewise functions and splines; for a
polygonal chain the same point is also called a *vertex*.

The chain touches the curve at its knots and runs straight
between them.

With enough segments the chain comes as close to the curve as you
like. It is exact only when the path is already made of straight
pieces. The standard names: seen as a function, the chain is a
*piecewise linear function*; the technique is *piecewise linear
approximation*.

Two limits. The curve must be continuous — no jumps. And for a
function the chain always moves left to right and never turns
back, because each `x` has only one `y`.

This is what a neural network does. Each neuron is one
`y = kx + b` followed by a bend — a kink where the line changes
direction. One neuron gives one bend, and one bend is one inner
knot of the chain. The network adds such pieces up into a
polygonal chain that fits the data. More neurons give more
segments and a closer fit; this is the idea behind the *universal
approximation theorem*. Without the bend, many lines added
together are still just one line.

The standard name for the bend is an *activation function*; the
simplest one, ReLU, is `max(0, x)`, and it is built later in
[task-0005](tasks/task-0005.md).

### Finding k and b: the simplest training

Imagine a line on the plane whose formula we do not know. We can
only read points off it.

```mermaid
xychart-beta
    title "y = 2x + 3"
    x-axis "x" [-2, -1, 0, 1, 2, 3]
    y-axis "y" -2 --> 10
    line [-1, 1, 3, 5, 7, 9]
```

The shape of the answer is known: `y = kx + b` describes every
non-vertical line. Unknown are the two numbers `k` and `b` for
*this* line. Finding them is called *fitting*, and it is the same
thing as training: the points are the training data, `k` and `b`
are the parameters.

The naive way is *brute-force search* (also *exhaustive search*
or *grid search*): try every pair. With `k` and `b` each going
from -5 to 5 in whole steps that is 11 x 11 = 121 pairs. Keep the
one that fits best.

"Fits best" must be a number. For each pair, compute the
predicted `y` at every known point, subtract it from the real
`y`, square the difference, and add the squares up. That number is the
loss of chapter 7 in a new form: 0 means a perfect fit. Divided
by the number of points it has a standard name, the *mean squared
error*. On the points `x = 0, 1, 2` (real `y = 3, 5, 7`):

| `k` | `b` | predicted `y` | differences | loss |
|----:|----:|---------------|-------------|-----:|
| 0   | 0   | 0, 0, 0       | 3, 5, 7     | 83   |
| 2   | 0   | 0, 2, 4       | 3, 3, 3     | 27   |
| 1   | 3   | 3, 4, 5       | 0, 1, 2     | 5    |
| 2   | 3   | 3, 5, 7       | 0, 0, 0     | 0    |

An honest note: for one exact line no search is needed — two
points are enough to compute `k` and `b` directly. Search matters
because real data is noisy and real models are not one line.

**The wall.** Brute force works for 2 parameters. With 100
candidate values per parameter, 2 parameters take 10,000 tries;
10 parameters take 100^10 = 10^20. A real network has thousands
to billions of parameters — impossible. So instead of trying
everything, we need to know in which direction to nudge each
parameter to make the loss smaller. That is *gradient descent*,
and computing those directions is the job of autograd
([task-0004](tasks/task-0004.md)).

### A more complex path: many lines, many numbers

Now a harder path: a sine wave, `y = sin(x)` for `x` from 0 to
2π. No single `y = kx + b` fits it. So we give up smoothness and
draw it as a polygonal chain, as in "From one line to any curve"
above. The x-axis labels are in degrees (360 degrees = 2π) to
keep them short.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#1f77b4, #d62728"}}}}%%
xychart-beta
    title "A sine wave and a chain of 8 segments"
    x-axis "x, degrees" [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345, 360]
    y-axis "y" -1.2 --> 1.2
    line [0, 0.26, 0.5, 0.71, 0.87, 0.97, 1, 0.97, 0.87, 0.71, 0.5, 0.26, 0, -0.26, -0.5, -0.71, -0.87, -0.97, -1, -0.97, -0.87, -0.71, -0.5, -0.26, 0]
    line [0, 0.24, 0.47, 0.71, 0.8, 0.9, 1, 0.9, 0.8, 0.71, 0.47, 0.24, 0, -0.24, -0.47, -0.71, -0.8, -0.9, -1, -0.9, -0.8, -0.71, -0.47, -0.24, 0]
```

The blue line is the sine wave; the red line is the chain. Its 9
knots are every 45 degrees, at `x` = 0, 45, 90, … 360, where the
red chain touches the blue curve.

Each segment is its own line, so it needs its own `k` and `b`
(here `x` is in radians, as in `sin(x)`):

| segment, degrees | `k`   | `b`   |
|------------------|------:|------:|
| 0 to 45          | 0.90  | 0.00  |
| 45 to 90         | 0.37  | 0.41  |
| 90 to 135        | -0.37 | 1.59  |
| 135 to 180       | -0.90 | 2.83  |
| 180 to 225       | -0.90 | 2.83  |
| 225 to 270       | -0.37 | 0.76  |
| 270 to 315       | 0.37  | -2.76 |
| 315 to 360       | 0.90  | -5.66 |

Two rows match by luck: the sine wave is symmetric around 180
degrees, so the chain does not bend at that knot. In general
every segment has its own pair: 8 segments are 16 numbers to
find, `N` segments are `2N`. More segments give a closer fit and
more parameters. This is why real models have so many of them.

It also makes the wall above concrete. Brute force over 16
numbers with 100 candidate values each is 100^16 = 10^32 tries —
hopeless already, for one small wave. Hence gradient descent
([task-0004](tasks/task-0004.md)).

An honest note: a neural network does not store the segments as
"if `x` is in this range, use this line". It writes the whole
chain as one formula, shown next.

### One formula for the whole chain

So far the chain is 8 separate lines, each with its own `k` and
`b` — 16 numbers — and each valid only on its own stretch of `x`.
Two observations make this simpler.

**Fewer free numbers.** The segments are not independent: each
must start where the previous one ends. With the knot positions
fixed, the heights of the 9 knots decide the whole chain. That is
9 numbers, not 16.

**One formula instead of 8.** Take a *bent line*, `max(0, x - a)`:
it is zero up to `x = a` and rises straight after it. Add several
bent lines, each starting at one knot and each multiplied by its
own number:

`y = b + c1*max(0, x - x1) + c2*max(0, x - x2) + ...`

Left of its knot a term adds nothing; right of it, it changes the
slope by its `c`. Take the 4-segment chain of the first chart:
knots (0, 0), (2, 12), (4, 16), (6, 12), (8, 0), slopes 6, 2, -2,
-6. The slope starts at 6 and drops by 4 at each inner knot:

`y = 6*max(0, x) - 4*max(0, x - 2) - 4*max(0, x - 4) - 4*max(0, x - 6)`

Check at `x = 3`: 6*3 - 4*1 = 14, halfway between 12 and 16. At
`x = 7`: 6*7 - 4*5 - 4*3 - 4*1 = 42 - 20 - 12 - 4 = 6, halfway
between 12 and 0. One formula, valid for every `x` from 0 to 8.

**The names.** `max(0, x)` is ReLU. Each term is one neuron, and
the sum is a neural network with one hidden layer. Its parameters
are the knot positions and the multipliers, and they are found by
training, not by hand. It is built in
[task-0005](tasks/task-0005.md).

**The wall again.** Even 9 numbers with 100 candidate values each
are 100^9 = 10^18 tries. Fewer parameters do not save brute
force; the search itself has to become smarter. That is gradient
descent ([task-0004](tasks/task-0004.md)).

## 11. The training loop: let the program search

**Idea.** Finding `k` and `b` by hand is tiresome. So we do not
do it by hand. We write a loop and let the program try thousands
of times, until the numbers are "more or less close". The loop is
four steps:

1. **Try** — change the parameters a little.
2. **Measure** — compute the loss.
3. **Keep or undo** — keep the change if the loss went down,
   otherwise put the old value back.
4. **Repeat.**

This is a *training loop*. One pass through it is an *iteration*
(or a *step*).

**Why.** Every neural network, including a real LLM, is trained
by a loop of this shape. Only step 1 gets smarter later. This
chapter builds the loop in its most naive form, to see that it
works — and exactly where it stops working.

**In plain words.** The standard terms, each one a plain idea:

- *Mean squared error* (MSE) — the loss used here. For every
  training point take real `y` minus predicted `y`, square it,
  and average the squares. 0 means a perfect fit. The table in
  chapter 10 showed the sums 83, 27, 5, 0; divided by the 3
  points they are the MSE.
- *Tolerance* — how small the loss must get before we call it
  good enough and stop.
- *Convergence* — the loss has stopped changing much; the search
  has settled. A run *converged* when it reached the tolerance.
  Here the tolerance decides "settled enough"; chapter 12 has no
  tolerance and shows the same thing in the numbers themselves
  (see "How many epochs are enough?").
- *Grid search* (brute force) — try every combination on a
  regular grid of values.
- *Random search* — try random changes. The kind built here
  keeps a change only when it helps, never accepts a worse loss,
  and so only ever walks downhill. Its standard name is *hill
  climbing* (the name comes from maximizing a score; minimizing
  a loss is the same walk turned upside down).

**"More or less close" is the real standard.** Training does not
stop when the loss is zero. It stops when the loss is small
enough, or when the budget of iterations runs out. For the real
models zero is never reached, and nobody waits for it.

**Here.** The loss is `MeanSquaredError.Of` in
[`MeanSquaredError.cs`](../llm/LearningLlm/MeanSquaredError.cs).
The two formulas of chapter 10 are
[`LineModel.cs`](../llm/LearningLlm/LineModel.cs)
(`y = kx + b`) and
[`ChainModel.cs`](../llm/LearningLlm/ChainModel.cs) (the sum of
bent lines, with the knots fixed). Two commands run the search,
with no input file — the training points are computed:

```text
dotnet run --project llm/LearningLlm -- fit-line --method grid
dotnet run --project llm/LearningLlm -- fit-line
dotnet run --project llm/LearningLlm -- fit-sine
```

`fit-line` also takes `--steps N` (the most iterations),
`--seed S` and `--tolerance T`; `fit-sine` takes the same and
`--segments N`.

### Search 1: try every pair

The training data is the 6 points of the chart in chapter 10:
`y = 2x + 3` at `x` = -2 … 3. The search does not know the 2 and
the 3; it sees only the points.

Grid search
([`GridSearch.cs`](../llm/LearningLlm/GridSearch.cs)) tries every
whole `k` and `b` from -5 to 5:

```text
Method:          grid search, k and b from -5 to 5 in steps of 1
Tries:           121
Best:            k = 2, b = 3
Loss:            0.000000
```

121 tries and an exact answer — but only because the true values
happen to lie on the grid. With `k = 2.4` no whole number is
right, and a finer grid costs more tries: steps of 0.5 are 441
pairs, steps of 0.01 are about a million. And this is 2
parameters. The wall of chapter 10 is unchanged.

### Search 2: nudge, and keep what helps

Hill climbing
([`HillClimbing.cs`](../llm/LearningLlm/HillClimbing.cs)) starts
from `k = 0`, `b = 0`. Each iteration picks ONE parameter at
random and moves it by a random amount between -0.1 and +0.1 — a
*nudge*. The whole of training is this loop (`Minimize`, slightly
shortened):

```csharp
while (best > options.Tolerance && iteration < options.MaxIterations)
{
    iteration++;

    var index = random.Next(parameters.Length);
    var before = parameters[index];

    parameters[index] += (random.NextDouble() * 2 - 1) * options.StepSize;

    var candidate = loss(parameters);

    if (candidate < best)
        best = candidate;
    else
        parameters[index] = before;
}
```

Try, measure, keep or undo, repeat. The loop knows nothing about
lines: it gets an array of numbers and a function that returns
the loss. The random numbers come from a seed, so the same seed
gives the same run (chapter 8).

On the line, with tolerance 0.0001:

```text
Stopped:         converged: the loss reached the tolerance 0.0001
Iterations:      256
Nudges kept:     108 (42.2%); the rest were undone
Found:           k = 2.0015, b = 2.9922
Final loss:      0.000056
```

| iteration | loss |
|----------:|-----:|
| 0         | 27.666667 |
| 50        | 16.469631 |
| 100       | 6.300069 |
| 150       | 1.617797 |
| 200       | 0.427489 |
| 225       | 0.007577 |
| 250       | 0.000157 |
| 256       | 0.000056 |

```mermaid
xychart-beta
    title "Hill climbing on y = 2x + 3: loss by iteration"
    x-axis "iteration" [0, 25, 50, 75, 100, 125, 150, 175, 200, 225, 250]
    y-axis "loss" 0 --> 28
    line [27.67, 21.9, 16.47, 11.42, 6.3, 4.0, 1.62, 0.95, 0.43, 0.01, 0]
```

Not `k = 2`, `b = 3` — but `2.0015` and `2.9922`. More or less
close, and no grid needed. Nearly half of the nudges helped,
because far from the answer almost any step in the right
direction lowers the loss. Close to the answer that changes: run
it with `--tolerance 0` and it uses all 10,000 iterations, keeps
only 123 of them (1.2%), and reaches loss 0.000000 to six
decimals.

### The same loop on the sine wave

Now the harder path of chapter 10. The model is the chain
formula:

`y = b + c1*max(0, x - a1) + c2*max(0, x - a2) + ...`

The knot positions `a` are fixed, every 45 degrees. The learned
parameters are `b` and the 8 multipliers `c` — 9 numbers, all
starting at 0. The training data is `sin(x)` every 5 degrees, 73
points. The loop is the same `Minimize`, not one line changed
([`FitSineStep.cs`](../llm/LearningLlm/FitSineStep.cs)).

```text
Iteration        Loss
        0    0.493151
    20000    0.023746
    40000    0.017318
    60000    0.013578
    80000    0.012172
   100000    0.010656
   113510    0.009998

Stopped:         converged: the loss reached the tolerance 0.01
Iterations:      113510
Nudges kept:     2576 (2.3%); the rest were undone

Final loss:      0.009998  (fitted by the search)
Hand-made chain: 0.001522  (same knots, heights taken from the curve)
Flat line y = 0: 0.493151  (the starting point)
```

It works: starting from a flat line, the program found a chain
that follows the wave, with nobody telling it what a sine is. A
loss of 0.01 means the chain is off by about 0.1 on average, on a
wave that goes from -1 to 1.

But compare the cost. The line took 256 iterations. The sine took
113,510, and only 1 nudge in 44 was kept.

**An honest result.** The hand-made chain of chapter 10 puts its
knots on the curve. That is not the best possible fit: such a
chain cuts the corners and always stays inside the bends, so a
chain that pokes a little outside them is closer on average. A
search should therefore beat the hand-made one. Ours does — but
late:

| iterations | fitted loss | against hand-made 0.001522 |
|-----------:|------------:|----------------------------|
| 20,000     | 0.023746    | 16 times worse |
| 200,000    | 0.007226    | 5 times worse |
| 1,000,000  | 0.003062    | 2 times worse |
| 3,500,000  | 0.001550    | about equal |
| 5,000,000  | 0.001236    | better |

(Run with `--steps 5000000 --tolerance 0`; about 20 seconds.) By
then only 0.4% of the nudges are kept: of every 280 tries, 279
are thrown away.

### The limit: most tries are wasted

Why so slow? Look at what one multiplier `c` does: it turns the
whole chain to the right of its knot. Nudge `c1` and every point
after the first knot moves. A change that helps near the start
hurts further along, so the loss goes up and the nudge is undone.
To really improve, several parameters must move together, each by
the right amount — and the loop moves one at a time, blindly.

It gets worse as the parameters grow. More segments should mean a
closer fit, and for the hand-made chain they do. The search
barely notices (20,000 iterations each):

| segments | parameters | fitted loss | hand-made loss |
|---------:|-----------:|------------:|---------------:|
| 4        | 5          | 0.030159    | 0.022452       |
| 8        | 9          | 0.023746    | 0.001522       |
| 16       | 17         | 0.020949    | 0.000097       |
| 32       | 33         | 0.013020    | 0.000006       |

The better chain exists; the random nudges cannot find it in
time. With a million parameters they never would.

The fix is to stop guessing. For every parameter one can
*compute* which way to nudge it, and how strongly, so that the
loss goes down — and then nudge all of them at once. That
computed direction is the *gradient*, and the loop that uses it
is *gradient descent* ([task-0004](tasks/task-0004.md)). The loop
stays: try, measure, repeat. Only "try at random, then keep or
undo" becomes "step where the loss falls".

**Real LLMs.** The same loop, run for millions of iterations
over billions of parameters, each iteration measuring the loss on
a small batch of text. Always gradient descent, never random
nudges. And it stops the same way: when the loss is low enough or
the budget is spent — never at zero.

### What we have just built is a neural network

Nothing new is needed to call it that. Each piece already has a
standard name:

| What we did | Standard name |
|-------------|---------------|
| `kx + b` followed by the bend `max(0, ...)` | a *neuron* |
| `k` | a *weight* |
| `b` | a *bias* |
| all the `k` and `b` together | the *parameters* |
| the bend `max(0, ...)` | the *activation function* (here ReLU) |
| the sum of bent lines | a *neural network* with one hidden layer |
| finding the numbers with the loop | *training* |
| the number that says how wrong we are | the *loss* |
| the numbers the loop ends with | the *trained model*, "the weights" |

Training itself is split into roles — who keeps the weights, who
adjusts them — in
[chapter 12](#who-adjusts-the-weights).

Three points to get exactly right:

- **A line alone is not yet a neuron** in the useful sense.
  Without the bend, any sum of lines is still one line. Fitting
  one plain line, as `fit-line` does, has its own name: *linear
  regression*. The sine chain — a sum of bent lines — is a real
  neural network. In our formula each neuron is
  `max(0, x - a)`: weight 1 and bias `-a`, fixed by hand; the
  multipliers `c` are the weights of the output, and they are
  what the loop learned.
- **"The weights" is loose talk.** People say it for all the
  parameters, biases included.
- **The numbers alone are not the network.** Our commands only
  print the fitted numbers. If we saved them to a file, that
  would be a *weights file* (a *checkpoint*) — but 9 numbers
  mean nothing without the formula they go into. A neural
  network is the *architecture* — the shape of the formula: how
  many neurons, how they are connected — plus the weights. This
  is the same split as in
  ["What exactly is 'the model'?"](#what-exactly-is-the-model)
  in Part 1.

Our neuron has one input, `x`. A real neuron takes many inputs,
`k1*x1 + k2*x2 + ... + b`, and a network has many neurons — which
is why the next step is a container for many numbers at once, the
tensor ([task-0003](tasks/task-0003.md)).

## 12. Hello, neuron: learn in the right direction

**Idea.** Chapter 11 guessed a nudge and undid it when it did not
help. Here we stop guessing. After every prediction we look at
how wrong it was, and move each number the way that makes it less
wrong. Nothing is ever undone.

**Why.** This is the step chapter 11 pointed to. We do it by hand
first, on the smallest case there is, to see that the "right
direction" is plain reasoning and not magic.

**The setup.** Two training points from `y = 2x + 3`: (0, 3) and
(1, 5). One neuron without a bend, `y = kx + b`. Both numbers
start at 0, and a loop has to find them. In the code k is
`Weight` and b is `Bias`.

**Here.** One hand-written file,
[`hello-neuron.cs`](../llm/neural/hello-neuron.cs), outside the
main solution:

```text
dotnet run llm/neural/hello-neuron.cs -- 1000
```

The number after `--` is how many epochs to train; the program
reads it into `epochsCount`. (An epoch is one full pass over the
training data — more on it below.)

It is a .NET 10 *file-based program*: one `.cs` file, no project
file. Its first line, `#:property PublishAot=false`, turns off
native compilation, so it builds without downloading packages.

### What we have here is one neuron

Exactly one, the simplest possible:

```mermaid
flowchart LR
    x(["x (input)"]) -- "weight k" --> n["neuron: k·x + b"] --> y(["y (output)"])
```

- one input, `x`;
- one weight, `k`, on the connection from the input;
- one bias, `b`, inside the neuron;
- no bend (no activation function), so it is a *linear* neuron
  and can only ever draw a straight line;
- two parameters in total.

The `Neuron` class *is* the neuron: it holds `Weight` and `Bias`,
and `Predict` computes its output. `Optimizer.AdjustWeights` is
how it learns, and `Train` is the training loop around both.

The program got here in three refactoring steps. The first version
kept k and b as loose variables in `Main`.

1. k and b moved into a `Neuron` class, together with the rule
   that changes them. That is what makes it possible to have many
   neurons later ([task-0005](tasks/task-0005.md)).
2. The adjusting moved out of the neuron into a separate
   `Optimizer` class. Now the neuron only holds its weights and
   computes the output. Why is explained in "Who adjusts the
   weights?" below.
3. The loop moved out of `Main` into a `Train` method. Now `Main`
   reads as three steps: create the neuron, train it, print the
   result. `Train` is the training loop of chapter 11.

### Is a neuron a perceptron?

Almost. A perceptron is one specific kind of neuron; "neuron" is
the general term.

- **Neuron.** A weighted sum plus a bias, followed by any
  activation function — or by none, like ours.
- **Perceptron** (Frank Rosenblatt, 1958). A weighted sum plus a
  bias, followed by a step: the output is 1 if the sum is above
  zero, else 0. It answers yes/no questions and has its own
  learning rule, very close to our two update lines.
- **Multilayer perceptron (MLP).** Layers of neurons with smooth
  bends. The name is historical: they are not strict
  perceptrons. We build one in
  [task-0005](tasks/task-0005.md).

Our program — a linear neuron trained with the delta rule — is
historically closest to ADALINE (Widrow and Hoff, 1960), the
perceptron's sibling.

### The loop: predict, compare, adjust

The whole of training is the `Train` method. `Main` calls it as
`Train(neuron, epochsCount, trainingData)`:

```csharp
private static void Train(Neuron neuron, int epochsCount, double[,] trainingData)
{
  for (int i = 0; i < epochsCount; i++)
  {
    for (int p = 0; p < trainingData.GetLength(0); p++)
    {
      var x = trainingData[p, 0];
      var expected = trainingData[p, 1];
      var output = neuron.Predict(x);
      Optimizer.AdjustWeights(x, expected, output, neuron);
    }
  }
}
```

and the two methods that they call, one in `Neuron` and one in
`Optimizer`:

```csharp
// in Neuron
public double Predict(double x)
{
  return Weight * x + Bias;
}

// in Optimizer
public static void AdjustWeights(double x, double expected, double output, Neuron neuron)
{
  var error = expected - output;
  neuron.Bias += LearningRate * error;
  neuron.Weight += LearningRate * error * x;
}
```

1. **Predict.** `Predict` computes `Weight * x + Bias` with the
   numbers we have now, and returns the output. `Train` passes it
   on to the next step.
2. **Compare.** `error = expected - output`, the first line of
   `AdjustWeights`. Its sign is the useful part: positive means
   the prediction is too low, negative means too high.
3. **Adjust.** Move `neuron.Bias` and `neuron.Weight` a little,
   using the error.

### The adjust rule, and why it works

`neuron.Bias += LearningRate * error;` — raising `b` raises `y`.
So when the prediction is too low (positive error) `b` must go up, and
when it is too high, down. The sign of the error already says which,
so no `if` is needed. The step is proportional to the error: a
big error gives a big step, a small error a small one. Near the
answer the steps shrink by themselves, and the number settles.

`neuron.Weight += LearningRate * error * x;` — `k` is multiplied
by `x`, so changing `k` changes the prediction `x` times as much. At
`x = 0` it has no effect at all: that point says nothing about
`k`, and its nudge is zero. A negative `x` turns the direction around, again
with no `if`: there, raising `k` lowers `y`.

`Optimizer.LearningRate` is the *learning rate*, set to `0.01`
in `Main` before training: how much of the error we correct in
one step.
Too large and the numbers jump over the answer; too small and training
takes long — and, less expected, ends further from the answer
(measured at the end of this chapter).

### Who adjusts the weights?

A fair question about the first `Neuron` class, which had its
own `AdjustWeights` method: does the neuron adjust its own
weights, or does it only keep them?

In the standard design it only keeps them and computes the
output. Adjusting is someone else's job. Training is split into
four roles:

| Role | Standard name | In our program |
|------|---------------|----------------|
| holds the weights, computes the output | *model* (neuron, layer) | `Neuron`: `Weight`, `Bias`, `Predict` |
| measures how wrong the output is | *loss function* | only the error, `expected - output`, computed inside `Optimizer.AdjustWeights`; the loss is never computed |
| works out which way to nudge each weight | *autograd* (backpropagation) | the "times `x`" reasoning above, done by hand, also inside `AdjustWeights` |
| applies the nudge | *optimizer* | `Optimizer.AdjustWeights`, with `Optimizer.LearningRate` |

**Error or loss?** Not the same thing. The *error* is
`expected - output` for one point, and it has a sign: positive
means the prediction is too low, negative too high. The *loss* is
one number that says how wrong the model is overall, and it is
never negative: here the error squared, and over all points the
average of the squares — the mean squared error of chapter 11.
Our program never computes the loss, yet it lowers it. The two
update lines are what you get by asking "which way does the
squared error go down?": its slope with respect to `b` is
`-2 * error`, and with respect to `k` it is `-2 * error * x`. We
step against the slope, and the 2 is absorbed into the learning
rate. That is exactly the calculation autograd will do for us in
[task-0004](tasks/task-0004.md).

Two things follow from the split:

- **The learning rate belongs to the optimizer**, not to the
  neuron. It says how big a step to take, and taking the step is
  the optimizer's work.
- **The neuron should not need the expected answer.** To compute
  an output it needs only `x`. The first `Predict` was handed
  `expected` too, only so that `AdjustWeights` could use it
  later.

A neuron that adjusts itself is fine when there is only one. The
split pays off with thousands of them: one optimizer updates
them all with the same rule, and no neuron has to carry its own
copy of it.

The program then made the split in code. `Neuron` now holds only
`Weight` and `Bias` and has `Predict(x)`. A separate `Optimizer`
class has `LearningRate` and `AdjustWeights`, and the loop passes
the output from one to the other.

**Are the error, the loss function and autograd part of the
optimizer?** No. In the standard design they are four separate
pieces, and each passes its result to the next:

| Piece | Gets | Gives |
|-------|------|-------|
| model | input | output |
| loss function | output, expected | loss |
| autograd | loss | a gradient for each weight |
| optimizer | gradients, learning rate | updated weights |

Our `Optimizer.AdjustWeights` does the last three jobs in its
three lines: the error, the "times `x`", and the update. That is
fine for one neuron. A strict optimizer receives the gradients
ready-made and only applies them. The autograd piece is built in
[task-0004](tasks/task-0004.md), and the MLP of
[task-0005](tasks/task-0005.md) uses the full split.

### Mistakes worth making

Three things went wrong on the way. Each one is a lesson.

- **Whole numbers cannot take small steps.** With `int`, a step
  of `learning_rate * error` rounds to nothing. The parameters
  must be `double`. (Real networks use `float`, 32 bits instead
  of 64, to save memory.)
- **Multiplying does not work.** `k *= 1.1` never leaves zero and
  never changes sign, and a fixed 10% step never settles — it
  keeps jumping around the answer. Adding a step proportional to
  the error fixes all three.
- **The points must take turns.** Training on point 1 for 1,000
  iterations and then on point 2 for 1,000 ends at about `k = 1`,
  `b = 4`. That fits (1, 5) and misses (0, 3): the second point
  undid the first. So both points go inside each iteration. One
  full pass over all the training data is an *epoch*.

### The result

With 1,000 epochs (`epochsCount`) and learning rate 0.01:

```text
Epoch max: 1000
Learning rate: 0.01
Weight: 1.9976635143676509, Bias: 3.001454560911526
```

The last line comes from `Neuron.ToString()`: `Weight` is k and
`Bias` is b.

Not 2 and 3, but off by less than 0.002 at both points. More or
less close — the same standard as in chapter 11. Other epoch
counts are in the table below.

### How many epochs are enough?

The same program, run with different epoch counts (learning rate
0.01, 2 points):

| Epochs                   | k                  | b                 |
| ------------------------ | ------------------ | ----------------- |
| 1                        | 0.0497             | 0.0797            |
| 10                       | 0.442969           | 0.709493          |
| 100                      | 1.790862           | 2.827530          |
| 1,000                    | 1.997664           | 3.001455          |
| 10,000                   | 1.9999999999999667 | 3.000000000000022 |
| 100,000                  | 1.9999999999999667 | 3.000000000000022 |
| 1,000,000 to 100,000,000 | 1.9999999999999667 | 3.000000000000022 |

(The first four rows are shortened to 6 decimals; the rest show
every digit the program prints. The current program prints k as
`Weight` and b as `Bias`.)

**Convergence.** The moment the numbers stop changing in any way
that matters: training has settled on its answer. "The model
converged" means the loss stopped going down. In the table `k`
and `b` move a lot between 100 and 1,000 epochs, a little
between 1,000 and 10,000, and not at all after — the run
converged by about 10,000 epochs. Chapter 11 used the same word
with a tolerance: there "settled" meant "the loss got below a
chosen number"; here nothing is chosen, the numbers just stop.

There are three phases.

1. **Learning.** From 1 to 1,000 epochs, every tenfold increase
   gets much closer to 2 and 3.
2. **Converged.** By 10,000 epochs the numbers are right to 13
   decimal places.
3. **Nothing changes.** After that not even the last digit moves.
   The error is now so small that `LearningRate * error` is
   below what a `double` can add to `b`, so the update rounds to
   nothing. The flat part of the curve is called a *plateau*.

So exactly 2 and 3 is out of reach for this rule in `double` —
but only by about 0.00000000000003.

The lesson is shared with real training: past convergence, extra
epochs only burn time. 100,000,000 epochs give the same numbers
as 10,000. Real training watches the loss and stops when it no
longer improves; this is called *early stopping*.

The learning rate decides how many epochs are needed, and also
where the numbers stop. That has a surprise in it — the next
section.

### A smaller learning rate is not more precise

The run above stops 0.00000000000003 short of 2 and 3. A natural
idea: take smaller, more careful steps and get closer. So
`learning_rate` was changed by hand in the file from 0.01 to
0.0001, with 100,000,000 epochs (an earlier version of the
program, which printed only `k` and `b`):

```text
k: 1.9999999999966689, b: 3.0000000000022204
```

Worse — a hundred times further away. Then the other way, the
rate set by hand to 0.1, again 100,000,000 epochs:

```text
k: 1.9999999999999971, b: 3.0000000000000018
```

Ten times closer than with 0.01. Measured for a row of rates,
each set by hand and run until an epoch changes nothing:

| Rate    | Epochs to settle | Final k            | Final b            | Error in b | 2.2e-16 / rate |
| ------- | ---------------- | ------------------ | ------------------ | ---------- | -------------- |
| 0.00001 | 5,741,668        | 1.9999999999666929 | 3.0000000000222045 | 2.2e-11    | 2.2e-11        |
| 0.0001  | 634,418          | 1.9999999999966689 | 3.0000000000022204 | 2.2e-12    | 2.2e-12        |
| 0.001   | 69,438           | 1.999999999999667  | 3.000000000000222  | 2.2e-13    | 2.2e-13        |
| 0.01    | 7,510            | 1.9999999999999667 | 3.000000000000022  | 2.2e-14    | 2.2e-14        |
| 0.1     | 772              | 1.9999999999999971 | 3.0000000000000018 | 1.8e-15    | 2.2e-15        |
| 0.5     | 120              | 1.9999999999999996 | 3                  | 0          | 4.4e-16        |
| 1       | 2                | 2                  | 3                  | 0          | 2.2e-16        |

(`2.2e-11` means 2.2 divided by 10 eleven times:
0.000000000022. The current program prints k as `Weight` and b
as `Bias`.)

**Why.** Training stops when the update `rate * error` is too
small to change `b`. A `double` near 3 cannot hold every number:
its neighbours are about 4.4e-16 apart, so an update under half
of that, 2.2e-16, rounds away. With a smaller rate the update
falls under this limit while the error itself is still large.
Rule of thumb: the final error is about `2.2e-16 / rate` — the
last column, next to the measured one. A ten times smaller rate
means a ten times larger final error and about ten times more
epochs. And 100,000,000 epochs were far too many both times:
rate 0.0001 settles after 634,418 epochs, rate 0.1 after 772.

**The other direction.** Larger rates settle faster and closer.
Rate 1 corrects the whole error in one step, and on this data it
lands on exactly 2 and 3 after two epochs. Above 1 every step
jumps over the answer. Up to 1.5 the jumps still shrink (rate
1.25 settles after 74 epochs). At 1.5 they stop shrinking: `k`
and `b` circle the answer forever. Above 1.5 they grow — this is
*divergence*, the opposite of convergence:

| Rate | After 10 epochs  | After 100 epochs      | End                     |
| ---- | ---------------- | --------------------- | ----------------------- |
| 1.5  | k 4.06, b 2.14   | k 0.05, b -0.06       | never settles           |
| 1.6  | k 11.8, b 3.68   | k 2,630,682, b 207,015 | not a number, epoch 5,103 |
| 2    | k 488, b 732     | k -1.4e24, b -2.2e24  | infinity, epoch 1,290   |

**These numbers belong to this tiny data set.** Two points, two
parameters, a line that fits exactly — here rate 1 is the best.
In real training rates near 1 diverge at once; usable rates are
far smaller, and the right one is found by trying. The learning
rate is a *hyperparameter*: a setting chosen by a person, not
learned by training. What carries over is the shape: too small
is slow and stops early, too large runs away, and smaller is not
the same as more precise.

**Does the rate have to stay the same?** No. One fixed rate is a
convention, not a requirement, in two senses.

1. **The same for `k` and `b`.** A separate rate for each would
   still work here. The standard is one rate for all parameters,
   because with millions of them nobody could tune each by hand.
   Real training often uses an optimizer such as Adam, which
   adapts the step size for every parameter automatically.
2. **The same during the whole run.** Not required either. A
   *learning rate schedule* starts with a large rate to move
   fast and shrinks it later. On our data that gains nothing:
   the table shows a large rate settling both faster and closer.
   Schedules matter in real training, where a large rate makes
   the loss bounce and a smaller one lets it settle.

For our program one fixed rate for both is the standard choice.

**The names.** The two update lines are *gradient descent*. For a
single neuron like ours the rule also has an older name, the
*delta rule*. The *gradient* is the slope of the loss for each
parameter: `-2 * error` for `b` and `-2 * error * x` for `k`, as
shown in "Error or loss?". Gradient descent steps *against* it.
That is why the program adds `error` and `error * x`: the
downhill direction, with the 2 folded into the learning rate.
Our loop updates after every single point; that
variant is called *stochastic* gradient descent.

**Against chapter 11.** On the line, hill climbing needed 256
tries and threw away more than half of them (108 kept, 42.2%); on
the sine it kept 1 in 44. Here there were 2,000 updates — 1,000
epochs of 2 points — and every one moved the right way. An honest
note: 2,000 is more than 256. With two parameters guessing is
cheap, and our learning rate is cautious. The gain is that
nothing is wasted, however many parameters there are — and that
is exactly where the random nudges failed.

**Real LLMs.** The same three steps — predict, compare, adjust —
with a learning rate and many epochs, or less than one: the
largest models see most of their text only once.

**What is still missing.** We found the directions by reasoning:
"raising `b` raises `y`". With thousands of parameters and bends
between them nobody can reason it out by hand. Computing the
gradient automatically, for any formula, is *autograd*
([task-0004](tasks/task-0004.md)).

### From one neuron to many

Is the next step a few more neurons, and then the next layer?
Yes, in that order, with one step before both.

1. **Add the bend.** Give the neuron ReLU. Without it any number
   of linear neurons added together is still one straight line
   ([chapter 10](#from-one-line-to-any-curve) showed why).
2. **Several neurons side by side**, plus one output neuron that
   sums them: one *hidden layer*. This is exactly the
   [one formula](#one-formula-for-the-whole-chain) of chapter 10,
   and it can fit the sine chain.
3. **Another layer** after the first one.

```mermaid
flowchart LR
    x(["x (input)"]) --> h1["neuron 1"] & h2["neuron 2"] & h3["neuron 3"]
    h1 & h2 & h3 --> o["output neuron: sum"]
    o --> y(["y (output)"])
```

Each neuron adds one bend. So `N` neurons give up to `N` bends
and up to `N + 1` straight pieces. That count holds for one input
and one hidden layer: with more layers the number of pieces grows
much faster than the number of neurons, and with many inputs the
pieces are flat patches, not lines.

What changes at step 2 is the adjust rule. The output neuron
keeps a rule like ours. A hidden neuron does not see the error
directly: "which way to step" has to be passed back to it through
the output neuron. This is *backpropagation* — working out each
weight's share of the error by going backwards from the output,
layer by layer.

For a few neurons it can be done by hand; beyond that it is
tiresome and easy to get wrong. That is exactly why
[task-0004](tasks/task-0004.md) automates it (autograd). Tensors
([task-0003](tasks/task-0003.md)) hold the many weights, and
[task-0005](tasks/task-0005.md) builds the network.

## What comes next

Chapter 12 replaced the guessing of chapter 11 with a reasoned
step, for one neuron. Next comes the machinery that does it for
many neurons, built in the order of the tasks: the tensor type,
then automatic gradients, then the first network — the bend and
the hidden layer of
["From one neuron to many"](#from-one-neuron-to-many) — trained
on text.
