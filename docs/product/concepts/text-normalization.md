# Text normalization

Cleaning a raw source text before tokenizing, so that variants of
the same thing become one [token](token.md). The result is the
normalized [text corpus](text-corpus.md).

## What it is

Raw text is full of distinctions that carry little meaning for a
small model: `М` versus `м`, five kinds of quotation mark, a stray
tab. Each one costs a [vocabulary](vocabulary.md) entry.
Normalization rewrites the text into a smaller, regular alphabet.

## Why an LLM needs it

A smaller vocabulary gives more examples per token from the same
corpus, and the small models of the next steps need every example
they can get. The cost is real: information is lost for good —
case, Latin words, digits. It is a trade, not a free win.

## In this project

Normalization is its own pipeline step with its own output file.
The `normalize` command
([`NormalizeStep`](../../../llm/LearningLlm/NormalizeStep.cs))
reads a raw source file and writes a **normalized text corpus**
file next to it (`book.txt` to `book.normalized.txt`), so the
normalized text can be opened and read. The tokenizer then reads
that file and never normalizes anything itself.

[`TextNormalizer`](../../../llm/LearningLlm/TextNormalizer.cs)
applies these rules in order (added as part of
[task-0001](../../tasks/task-0001.md)):

1. Lowercase everything.
2. Fold non-breaking space and tab to a space.
3. Fold quote variants (`«»“”„`) to `"`.
4. Replace `…` with `...`, `;` with `,`, en dash with em dash.
5. Keep only `а`-`я`, `ё`, space, newline and `. , ! ? — - "`;
   drop every other character.
6. Collapse runs of spaces and runs of blank lines.

The result has at most 42 distinct characters (33 letters,
2 whitespace, 7 punctuation) — down from 116 in the raw local
corpus. To skip normalization, run `tokenizer-train` and
`tokenize` on the raw file.

## Example

`Привет,  Мир; 2024…` becomes `привет, мир, ...` — case folded,
`;` turned into `,`, digits dropped, double space collapsed.

## How real LLMs differ

Real LLMs normalize very little — usually only Unicode
normalization. They keep case, digits and every script, because
subword tokenizers and large corpora can afford the bigger
vocabulary.
