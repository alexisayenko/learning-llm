# Journal

A running log of what was done and what was learned, newest first.
One entry per working day. Concept explanations live in
[`product/concepts/`](product/concepts/); this file records the
path — the questions asked along the way and the answers found.

## 2026-12-18

### Project set up

- Purpose fixed: learn LLM concepts by building a naive LLM by
  hand. Academic only.
- Stack: C# / .NET, no ML libraries for now — the mechanism must
  stay visible. Nearly all reference material is Python, so
  reading it means translating, which is part of the learning.
- Build order agreed: ten steps in four milestones, from a
  character tokenizer to a tiny GPT, then BPE and a vector
  database ([`milestones.md`](milestones.md#planned)).

### task-0001 — corpus and character tokenizer

- Built the first step ([task-0001](tasks/task-0001.md)). Code,
  all under `llm/LearningLlm/`:
  - [`Corpus.cs`](../llm/LearningLlm/Corpus.cs) — loads the
    text file.
  - [`TextNormalizer.cs`](../llm/LearningLlm/TextNormalizer.cs)
    — lowercases and filters the text.
  - [`Vocabulary.cs`](../llm/LearningLlm/Vocabulary.cs) —
    distinct characters and their ids.
  - [`CharTokenizer.cs`](../llm/LearningLlm/CharTokenizer.cs)
    — encode and decode.
  - [`NormalizeStep.cs`](../llm/LearningLlm/NormalizeStep.cs)
    — the `normalize` command: raw source file in, normalized
    text corpus file out.
  - [`TokenizeStep.cs`](../llm/LearningLlm/TokenizeStep.cs) —
    the `tokenize` command: corpus file in, vocabulary and token
    ids printed.
  - [`Program.cs`](../llm/LearningLlm/Program.cs) — picks the
    command.
  - Tests: [`llm/LearningLlm.Tests/`](../llm/LearningLlm.Tests/).
- Corpus: a Russian book of about 135k characters, kept local
  and out of git. The source file was Windows-1251 and had to be
  converted to UTF-8; download-site boilerplate was stripped.

Questions and answers:

- **Why is the vocabulary 116 tokens?** Because the tokenizer is
  character-level: the vocabulary is the set of distinct
  characters in the text. This book has 116 — 59 Cyrillic
  letters, 29 Latin letters, 6 digits, 19 punctuation marks and
  3 whitespace characters. Another text gives another size.
- **So tokens are all the characters?** Here, yes: one token is
  one character. Real LLMs use subword pieces from a vocabulary
  of roughly 50-100k; that comes with BPE in task-0009.
- **Cyrillic only, case-insensitive?** Mostly. Lowercasing and
  dropping Latin letters and digits shrinks the vocabulary, so
  each token has more examples — good for the small models
  ahead. Space, newline and basic punctuation stay, or generated
  text would lose word and sentence boundaries. Result: 42
  tokens. Case folding is `ToLowerInvariant` at the top of
  `Normalize` in
  [`TextNormalizer.cs`](../llm/LearningLlm/TextNormalizer.cs);
  running `tokenize` on the raw file skips the whole step.
  Decided for simplicity:
  [ADR-0001](tech/decisions.md#adr-0001--cyrillic-only-case-insensitive-text).
- **Where is the normalized text?** It was nowhere: it existed
  only in memory during a run. Now normalization is its own step
  ([`NormalizeStep.cs`](../llm/LearningLlm/NormalizeStep.cs))
  that writes a normalized text corpus file next to the raw
  source (`book.txt` to `book.normalized.txt`), and the tokenizer
  ([`TokenizeStep.cs`](../llm/LearningLlm/TokenizeStep.cs))
  reads that file as is. The chain: raw source file, normalized
  text corpus file, vocabulary and token ids.

### The pipeline so far

Each step turns one artifact into the next:

1. **Get the raw text** — a book downloaded as a text file.
   By hand.
2. **Clean** — convert Windows-1251 to UTF-8 and strip the
   download-site boilerplate. By hand, once.
3. **Normalize** — lowercase, keep only the small Russian
   alphabet; writes the normalized text corpus file.
   [`NormalizeStep.cs`](../llm/LearningLlm/NormalizeStep.cs),
   [`TextNormalizer.cs`](../llm/LearningLlm/TextNormalizer.cs).
4. **Build the vocabulary** — distinct characters of the
   normalized corpus, each with an id.
   [`Vocabulary.cs`](../llm/LearningLlm/Vocabulary.cs).
5. **Encode** — turn the text into token ids (and decode back).
   [`CharTokenizer.cs`](../llm/LearningLlm/CharTokenizer.cs).
   Steps 4 and 5 run together as the `tokenize` command
   ([`TokenizeStep.cs`](../llm/LearningLlm/TokenizeStep.cs)).

Next, [task-0002](tasks/task-0002.md) adds: count bigrams
(train), then generate text.
