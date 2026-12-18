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
