# 0003 — Neural network designer: model, scope and presentation

Status: **accepted, applied**. Date: 2026-12-29.

Behaviour of the page: [`../ui-ux.md`](../ui-ux.md).
How it is edited (wiring, the data table, the neuron popup, the graphs):
[ADR 0004](0004-neural-network-designer-editing.md). Themes and the theory's languages:
[ADR 0005](0005-neural-network-designer-themes.md).
Work history: [task-0099](../../tasks/task-0099.md) onwards.

## Context

`/designer/` (until 2026-12-30 the homepage's `/lab/neural-network-designer/`) is the owner's page for learning neural networks. It grows one small
step at a time, so what is not built yet matters as much as what is.

## Decisions

### Desktop only

The page is designed and checked for desktop. No work goes into phones; some touch sizing from the
first steps remains in the CSS.

### Plain SVG and JavaScript, no library

The canvas and the graphs are hand-built SVG in one module,
[`nn-designer.js`](../../../designer/nn-designer.js). The model functions in it are exported and
tested by [`nn-designer.test.mjs`](../../../designer/nn-designer.test.mjs).

### A neuron is weights, a bias and an activation function

One weight per input, one bias, one activation function chosen per neuron: None, ReLU, Sigmoid or
Step. Step stays on the list, marked outdated.

### Names of the outputs

A neuron's output is always **h** (h₁, h₂, h₃) and its activation function **a[·]**, as in Prince,
_Understanding Deep Learning_ (the owner's choice, 2026-12-30). The network's outputs are drawn apart from the neurons:
a ŷ cell, fed by the h wired to the network output, and a y cell
with the target. y and ŷ belong to the network, not to a neuron.

### Several outputs

_2026-12-30, the owner's choice._ The data may hold several target columns y1…ym, each with its own
ŷ. A neuron's h can be wired to one ŷ and a ŷ takes one neuron. The loss is the sum of the squared errors of the wired outputs. The saved state
holds the targets and wires as lists and still reads the earlier single values.

### Colour says where a number comes from

Given data (x, y) is violet. What training fits is coloured: weights green, bias blue. What the
network computes (h, ŷ) is yellow. On the light ground of the Original theme the yellow text is
darkened for contrast, lines and point fills are not (the owner approved it, 2026-12-30).

### The training data is its own object

A table: one row per example, columns x1…xn for the inputs and y1…ym for the targets, with n and m
independent, each 1 to 10. It belongs to no neuron. A row is called an **example** on the page.

### Linking and editing

_2026-12-30: the decisions on linking, on where data and a neuron's numbers are edited, and on the
graphs moved to [ADR 0004](0004-neural-network-designer-editing.md)._

### Saved in the browser only

The state is kept in `localStorage` with a version number; anything that does not read as a sound
state is dropped. **Reset** clears it. The theme and the theory language are kept apart (ADR 0005).

### Staggered parameter lines

Weight and bias lines alternate between two lengths, so a box with many inputs can be narrow.

### At most three neurons, for now

_2026-12-30, the owner's choice (it was two, in series)._ Three neurons wired in any way without a
loop: series, parallel or several into one. A limit of the current step (`MAX_NEURONS`), not of the
idea.

### The Theory tab stays short, in the owner's wording

A few numbered points, text only, in English and Russian. A longer section with a sine figure and the table and graph of the
linear point were built and then removed to keep to the essence. Wording that is not on the site,
and the owner's original Russian phrasing, are kept in [`../definitions.md`](../definitions.md).

## Not decided

How training will look and work.

## Next steps

1. Training: fitting w and b.

## Amendment · 2026-12-30

The page left the homepage for this repo and is served at
<https://ai.isayenko.net/designer/>
([ADR-0004](../../tech/decisions.md#adr-0004--one-repo-and-one-site-at-aiisayenkonet),
[task-0165](../../tasks/task-0165.md)). It is now a standalone page:
[`base.css`](../../../designer/base.css) carries the colours, type and
heading rules it took from the homepage, and a link to the site's
index page replaces the masthead and footer.
