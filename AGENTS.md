# AGENTS.md

Mirror of CLAUDE.md — keep identical.

Fast-path context for Claude Code. Full human-oriented docs:
[docs/](docs/). `AGENTS.md` mirrors this file; both are kept in step.

## Key principle

> Learn by building — every LLM concept gets a naive, self-made
> implementation.

Academic research only. Understanding beats performance: a piece
earns its place by explaining a concept, not by being fast, clever
or production-grade. Anything that hides the mechanism behind a
library gets cut.

## Product

A learning project: a naive, self-made ("poor man's") LLM built
step by step to understand how LLMs work. No users, no
monetization. Concepts to cover: LLM / AI, machine learning, neural
network, transformer, text corpus, token, tokenizer, vocabulary,
context, tensor, vector database, stochastic vs deterministic —
full list in [docs/product/README.md](docs/product/README.md).

## Tech stack

The LLM: C# / .NET, no ML libraries for now — foundational concepts are
implemented by hand. The code lives in `llm/`
(console app `LearningLlm`, corpus in `llm/data/`): build with
`dotnet build llm/LearningLlm.slnx`. There are no automated
tests — a step is checked by running its command. The run is a
pipeline of commands, each turning one file into the next, all run
as `dotnet run --project llm/LearningLlm -- <command>`:
`normalize <input> [output]` (raw source file to normalized text
corpus file), `tokenizer-train <corpus> [vocab]` (vocabulary file,
`id`/`token` TSV), `tokenize <corpus> [--vocab FILE]` (token ids,
using the vocabulary file), `bigram-train <corpus> [--vocab FILE]
[--model FILE]` (bigram count table as a TSV model file, plus the
loss), `bigram-generate <model> [--length N]
[--temperature T] [--seed S] [--greedy] [--start TEXT]` (generated
text), `ngram-train <corpus> --n N [--vocab FILE] [--model FILE]
[--validation F] [--smoothing K]` (sparse n-gram model file
`<corpus name>.<N>gram.tsv`, plus train and validation loss) and
`ngram-generate <model> [bigram-generate options]
[--corpus FILE]` (generated text, plus the longest run copied
from the corpus). Two commands stand outside the pipeline and
take no file: `fit-line [--method grid|climb] [--steps N]
[--seed S] [--tolerance T]` (finds the `k` and `b` of
`y = 2x + 3` from its points, by grid search or hill climbing)
and `fit-sine [--segments N] [--steps N] [--seed S]
[--tolerance T]` (fits a chain of segments to a sine wave by
hill climbing; prints the loss as it falls). Hand-written
single-file programs live in `llm/neural/`, outside the solution:
`dotnet run llm/neural/hello-neuron.cs -- 1000`.

## The site

This repo is the whole of <https://ai.isayenko.net>, one Cloudflare
Worker with static files:

| Path | Source |
| --- | --- |
| `/` | `site/index.html` |
| `/ontology/` | `ontology/` (MkDocs Material; [ontology/CLAUDE.md](ontology/CLAUDE.md)) |
| `/llm/` | `docs/journal/` and `site/pages/`, built by `site/build.mjs` |
| `/designer/` | `designer/`, plain HTML, CSS and JS with no library |

`npm run build` in `site/` writes `site/dist/` (needs Node and
`pip install -r ../ontology/requirements.txt`). `llm.isayenko.net`
redirects to `/llm/` ([`site/worker.js`](site/worker.js)). The site has
been live since 2026-12-30. Deploy from `main` only, for now by hand (the
GitHub workflow is held):
[docs/tech/ci-cd.md](docs/tech/ci-cd.md#deploy-this-project).

The designer has tests (`npm test` in `site/`); the LLM code has
none. Its decisions, spec and the owner's definitions are in
[docs/designer/](docs/designer/ui-ux.md).

## Site verification scope

The site is used only in a desktop browser on a Mac. The journal is
verified in the light scheme; do not test or polish phone widths,
touch or dark mode. The designer's Original theme also follows the
dark scheme.

## Project-meta

General infrastructure work, releases and store uploads go through a
[project-meta](https://github.com/alexisayenko/project-meta) session,
not this project's session. Details:
[docs/README.md](docs/README.md#project-meta).

## Working in a shared checkout

[TODO: delete if only one session ever works in this checkout.]
Several sessions may work in this one checkout at once:

- Run `git status` first; files already modified or untracked belong
  to other work — never edit, stage or commit them.
- Stage explicit paths only (`git add <file>`), never `git add -A`
  or `git add .`.
- Never `git stash pop` / `apply` blindly — an old, unrelated stash
  may sit in the list.

## Docs change with code

A change that makes a doc wrong fixes that doc in the same commit.
Task-file updates ship with the work they describe
([docs/tasks/README.md](docs/tasks/README.md)).
Concept notes in [docs/product/concepts/](docs/product/concepts/)
are written as each concept is learned.
[docs/journal/](docs/journal/README.md) is the conspect — teaching notes on
how the LLM is built, one chapter per step; each new step adds or
extends a chapter.

## Repo

[alexisayenko/learning-llm](https://github.com/alexisayenko/learning-llm)
(public, SSH).

## Where to look for more

- [README.md](README.md) — repo entry point + structure
- [docs/README.md](docs/README.md) — docs subtree map
- [docs/tech/ci-cd.md](docs/tech/ci-cd.md) — CI/CD playbook
- [TODO: add project-specific docs as they land]
