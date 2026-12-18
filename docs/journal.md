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

- Built `Corpus`, `Vocabulary` and `CharTokenizer`
  ([task-0001](tasks/task-0001.md)).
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
  tokens, done by a separate `TextNormalizer` step; `--raw`
  skips it.
  Decided for simplicity:
  [ADR-0001](tech/decisions.md#adr-0001--cyrillic-only-case-insensitive-text).
