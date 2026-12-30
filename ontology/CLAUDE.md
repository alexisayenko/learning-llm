# CLAUDE.md

**AI / ML / LLM Ontology** — a personal knowledge base mapping
artificial intelligence end-to-end as a multi-level ontology.

Fast-path context for Claude Code. Human-oriented entry point:
[README.md](README.md). Full tree + branch map:
[kb/index.md](kb/index.md).

## Key principle

> Map the field as a connected graph, not a flat glossary. Every
> node links upward (the broader category it specializes) and
> sideways (concepts in other branches it depends on or mirrors).

Many concepts legitimately live in several branches — vector DB
(retrieval + infrastructure), attention (deep learning +
Transformer), the agent loop (reinforcement learning + agents),
memory (knowledge/memory + agents). The tree is the primary
index; cross-links carry the real structure. Notes that float
free of the graph are the first thing pruned.

## Product

A personal, single-author knowledge base on AI/ML/LLMs.
Markdown-only. Files stay flat (`01-…26-`); the four groups below
are a reading lens in `kb/index.md`, not a folder hierarchy.

- **I. Concepts** (1–8): AI · ML · Deep Learning · Math/Data ·
  Foundation Models · Language Models · Transformer · Internals
- **II. Building** (9–19): Data & Datasets · Training · Evaluation ·
  Inference · Reasoning · RAG · Knowledge & Memory · Agents ·
  Tools/Protocols · AI Engineering · Model Lifecycle
- **III. Operating** (20–24): Safety/Governance/Alignment ·
  Security & Threat Model · Cost & Economics · Infrastructure ·
  Interfaces
- **IV. World** (25–26): Vendor & Model Ecosystem · People & Lineage

`Knowledge & Memory` (15), `Agents` (16), and `Model Lifecycle`
(19) straddle groups by design — operational lenses, not strict
categories. **OpenClaw** is tracked as its own class — a *personal
agent runtime* (LLM + tools + memory + channels + cron + real
accounts) — appearing in branches 25, 16, and 21.

Audience: the author. Not a shipped product.

## Branch volatility

Different branches age at different rates — relevant when deciding
what to update:

- **Stable scaffolding (1–24, conceptual):** changes slowly.
- **Churns fast (25):** vendors/models shift monthly — expect
  frequent edits and stale entries (OpenClaw included).
- **Grows by accretion (26):** people/lineage; append, rarely revise.

## Tech stack

Markdown source under `kb/`, rendered with **MkDocs Material**
(`mkdocs.yml`). Source `.md` is authoritative; the build is disposable.
It is built and deployed with the rest of the site, at
<https://ai.isayenko.net/ontology/>
([deploy](../docs/tech/ci-cd.md#deploy-this-project)).

## Repo

The `ontology/` folder of
[alexisayenko/learning-llm](https://github.com/alexisayenko/learning-llm),
imported from `project-ai-ontology` with its history on 2026-12-30.

## Where to look for more

- [README.md](README.md) — repo entry point + structure
- [kb/index.md](kb/index.md) — full tree + branch map
