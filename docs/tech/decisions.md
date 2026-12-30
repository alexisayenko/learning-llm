# Decisions

Architectural decision records (ADRs), oldest first. Superseded
decisions stay, struck through, with a pointer to what replaced
them — see [`README.md`](README.md).

## ADR-0001 — Cyrillic only, case-insensitive text

Status: Accepted · 2026-12-18 · serves
[task-0001](../tasks/task-0001.md)

**Decision.** For now the model sees only lowercase Russian text:
the 33 Cyrillic letters, space, newline and basic punctuation
(`. , ! ? — - "`). Upper case is folded to lower case; Latin
letters, digits and every other symbol are dropped. At most 42
tokens.

**Why.** Simplicity. A small vocabulary keeps every later step
easy to inspect — count tables, embeddings and probabilities fit
on a screen — and gives each token more examples in a small
corpus.

**Cost.** Case, Latin words and numbers are lost, so the model
can neither read nor produce them.

**Alternatives considered.**

- Keep all 116 raw characters — closer to the source, but a
  sparser and harder-to-read model.
- Letters and space only (34 tokens) — simpler still, but text
  loses sentence and line boundaries.

**How.** `TextNormalizer` runs as its own `normalize` step, which
writes a normalized text corpus file; the vocabulary is built
from that file. Concept note:
[text normalization](../product/concepts/text-normalization.md).

Revisit when the tokenizer moves to subwords
([task-0009](../tasks/task-0009.md)).

## ADR-0002 — One token is one character

Status: Accepted · 2026-12-18 · serves
[task-0001](../tasks/task-0001.md)

**Decision.** For now a token is exactly one character. Subword
tokens of variable length (byte-pair encoding) wait until
[task-0009](../tasks/task-0009.md), after the tiny GPT works.

**Why.** Simplicity and visibility:

- With 42 tokens every table fits on a screen; with 1,000 subword
  tokens a bigram table has a million cells.
- The book is only 135k characters. Bigger tokens mean fewer
  tokens and far more combinations, so counts get sparser.
- Hand-written training code slows down with vocabulary size.
- Swapping the tokenizer under a working model later shows
  exactly what subwords buy.

**Cost.** Sequences are long, and the model has to learn
spelling before it can learn words.

**Alternatives considered.**

- Byte-pair encoding now, with a vocabulary of 500-1,000 tokens.
  With BPE the vocabulary size is chosen and token lengths follow
  from the data; there is no "maximum token size" to set.
- Word tokens — a vocabulary of thousands on a corpus this small.

## ADR-0003 — No automated tests

Status: Accepted · 2026-12-18

**Decision.** The project has no test project. Each step is
checked by running its command and reading the output. The xUnit
project `LearningLlm.Tests` is removed.

**Why.** This is a learning project, where understanding beats
robustness.

**Cost.** Regressions are caught by eye — acceptable at this
size.

**Alternatives considered.**

- Keep the xUnit suite — rejected: maintenance weight and noise
  that teaches nothing about LLMs.

### Amendment · 2026-12-30

The decision covers the LLM code only. The neural network designer
came with its tests, which stay and run before a deploy
([task-0165](../tasks/task-0165.md)).

## ADR-0004 — One repo and one site at ai.isayenko.net

Status: Accepted · 2026-12-30 · serves
[task-0165](../tasks/task-0165.md)

**Decision.** The LLM journal, the AI ontology and the neural network
designer live in this repo and are published as one site,
`ai.isayenko.net`: an index page, `/ontology/`, `/llm/` and
`/designer/`. One Cloudflare Worker with static files serves it and
redirects `llm.isayenko.net`. The colour and consciousness ontologies
stay separate.

**Why.** One subject was split across three repos and three
addresses.

**Cost.** The designer's source, decisions and task files became
public. It loses the homepage's masthead, and networks saved on the
old address do not carry over. The build needs both Node and Python.

**Alternatives considered.**

- `project-ai-ontology` as the base: fewer files and commits, and its
  GitHub Pages hosting would have been replaced anyway.
- A new private repo: keeps the designer private, at the cost of a
  third setup and two archived public repos.
- A redirect rule in the Cloudflare dashboard for `llm.isayenko.net`:
  kept in the repo as a few lines of Worker instead.

**How.** The histories were imported with their authors, dates and
messages; commit hashes changed. MkDocs stays for the ontology.
