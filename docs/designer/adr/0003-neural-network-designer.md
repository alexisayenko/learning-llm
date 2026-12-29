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

An inner neuron's output is **a**. The network's output is the prediction **ŷ**, compared with the
target **y**. y and ŷ belong to the network, not to a neuron.

### Colour says where a number comes from

Data (x, y) is in the text colour. What training fits is coloured: weights green, bias blue. Outputs
(a, ŷ) are yellow.

### At most two neurons, in series, for now

A limit of the current step (`MAX_NEURONS`), not of the idea.

### Graphs are part of the side panel

The selected neuron and the network each have a graph with fixed axes from −5 to 5, so that a change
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
