# 0003 — Neural network designer: model, scope and presentation

Status: **accepted, applied**. Date: 2026-12-29.

Behaviour of the page: [`../ui-ux/neural-network-designer.md`](../ui-ux/neural-network-designer.md).
Work history: [task-0099](../tasks/task-0099.md) onwards.

## Context

`/lab/neural-network-designer/` is the owner's page for learning neural networks. It grows one small
step at a time, so what is not built yet matters as much as what is.

## Decisions

### Desktop only

The page is designed and checked for desktop. No work goes into phones; some touch sizing from the
first steps remains in the CSS.

### Plain SVG and JavaScript, no library

The canvas and the graphs are hand-built SVG in one module,
[`nn-designer.js`](../../web/assets/nn-designer.js). The model functions in it are exported and
tested by [`nn-designer.test.mjs`](../../test/nn-designer.test.mjs).

### A neuron is weights, a bias and an activation function

One weight per input, one bias, one activation function chosen per neuron: None, ReLU, Sigmoid or
Step. Step stays on the list, marked outdated.

### Names of the outputs

A neuron's output is always **a** (a₁, a₂). The network's outputs are drawn apart from the neurons:
a ŷ cell, fed by the a wired to the network output, and a y cell
with the target. y and ŷ belong to the network, not to a neuron.

### Colour says where a number comes from

Data (x, y) is dark purple, a lighter purple on the dark
theme. What training fits is coloured: weights green, bias blue. Outputs
(a, ŷ) are yellow.

### The training data is its own object

A table: one row per example, columns x1…xn for the inputs and y1…ym for the targets, with n and m
independent. It belongs to no neuron. For now m is 1, because the network has one output; several
outputs need more than one output neuron.

### Nothing is linked by default

The owner's decision: the user makes every link, from x to an input and from an a to ŷ. With no
output wired there is no prediction, error or loss, and nothing to train on. A state saved before the
output wire was stored keeps the links it showed.

### Input k of every neuron takes x_k

Every neuron has one input per x column, not linked at first. An input without a link is 0, so it adds
nothing to the sum and its weight gets no gradient in training later; the weight is kept. It is drawn
as a short stub, not as a faint line to the data. A link
from another neuron replaces the x on the input it enters. A neuron has one output, which may feed
several neurons (with two neurons there is only one to feed). Built as proposed, not yet confirmed by
the owner: a click toggles a link, an unconnected input counting as nothing, and the selected row feeding
the diagram.

### Saved in the browser only

The state is kept in `localStorage` with a version number; anything that does not read as a sound
state is dropped. **Reset** clears it.

### Staggered parameter lines

Weight and bias lines alternate between two lengths, so a box with many inputs can be narrow.

### Data is edited in one place

The table holds the x and y values and the number of inputs. What belongs to one neuron (name, f, its
graph, w and b) is in that neuron's popup, opened by a click on it. The side panel keeps the network's
graph.

### At most two neurons, in series, for now

A limit of the current step (`MAX_NEURONS`), not of the idea.

### Each neuron and the network have a graph

The selected neuron (in its popup) and the network (in the side panel) each have a graph with fixed axes from −5 to 5, so that a change
of a weight or the bias visibly moves the line. There is no switch to turn a neuron off: removing it
and disconnecting it cover that.

### The Theory tab stays short, in the owner's wording

A few numbered points, text only. A longer section with a sine figure and the table and graph of the
linear point were built and then removed to keep to the essence. Wording that is not on the site,
and the Russian originals, are kept in [`../content/labs.md`](../content/labs.md).

## Not decided

How training will look and work.

## Next steps

1. Parallel neurons feeding an output neuron.
2. Training: fitting w and b.
