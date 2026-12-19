# How we build an LLM from scratch

A conspect: teaching notes that walk through building a small
language model by hand, one step at a time. Read the parts in
order.
Each chapter gives the idea, why it is needed, how this project
does it (with the code to open), and how real LLMs differ.

Deeper notes on single terms live in
[`product/concepts/`](../product/concepts/); what exactly was changed
and when is in the git history and the
[task files](../tasks/C1.md), not here.

## The parts

1. **[N-gram language model](n-gram-language-model.md)** — text
   and statistics, chapters 1 to 9: turn text into tokens, count
   what follows what, and predict from those counts.
2. **[Neural network](neural-network.md)** — chapters 10 to 14: a
   formula with learned parameters replaces the table of counts,
   one neuron learns its two numbers, an activation function
   bends its line into a hinge, and a layer of such neurons fits
   a polygonal line to a path the reader draws. The whole idea
   in five steps:
   [In short](neural-network.md#in-short).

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
| Raw data | the downloaded `book.txt` (sample: [`sample.txt`](../../llm/data/sample.txt)) |
| Data cleaning | by hand: encoding, site boilerplate |
| Text normalization | `normalize` command ([`NormalizeStep.cs`](../../llm/LearningLlm/NormalizeStep.cs)) |
| Training corpus | `book.normalized.txt` (sample: [`sample.normalized.txt`](../../llm/data/sample.normalized.txt)) |
| Tokenizer training | `tokenizer-train` command ([`TokenizerTrainStep.cs`](../../llm/LearningLlm/TokenizerTrainStep.cs)) |
| Vocabulary | `book.vocab.tsv` (sample: [`sample.vocab.tsv`](../../llm/data/sample.vocab.tsv)) |
| Tokenization | `tokenize` command ([`TokenizeStep.cs`](../../llm/LearningLlm/TokenizeStep.cs)), encode in [`CharTokenizer.cs`](../../llm/LearningLlm/CharTokenizer.cs) |
| Detokenization | decode in [`CharTokenizer.cs`](../../llm/LearningLlm/CharTokenizer.cs) |
| Token IDs | an `int[]` in memory, printed by `tokenize` |
| Training | `bigram-train` command ([`BigramTrainStep.cs`](../../llm/LearningLlm/BigramTrainStep.cs)); `ngram-train` command ([`NgramTrainStep.cs`](../../llm/LearningLlm/NgramTrainStep.cs)) |
| Model (parameters) | the counts: `book.bigram.tsv` (sample: [`sample.bigram.tsv`](../../llm/data/sample.bigram.tsv)); `book.<n>gram.tsv` (sample: [`sample.3gram.tsv`](../../llm/data/sample.3gram.tsv)) |
| Inference | `bigram-generate` command ([`BigramGenerateStep.cs`](../../llm/LearningLlm/BigramGenerateStep.cs)); `ngram-generate` command ([`NgramGenerateStep.cs`](../../llm/LearningLlm/NgramGenerateStep.cs)) |

One trap in the vocabulary: "decoding" is also used for the way
the next token is picked during inference (greedy decoding,
sampling), so turning ids back into text is called
detokenization here.

Each blue box is a step you can run, and each step leaves a file
or an output you can look at. Nothing is hidden inside a library:
the project uses C# with no machine-learning packages, so every
mechanism is in plain code.

---

Next: [N-gram language model](n-gram-language-model.md)
