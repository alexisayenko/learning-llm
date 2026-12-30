# 0004 — Neural network designer: wiring, data and editing

Status: **accepted, applied**. Date: 2026-12-30.

Takes over the decisions on linking, editing and graphs from
[ADR 0003](0003-neural-network-designer.md), which keeps the model and the scope. Behaviour in
detail: [`../ui-ux/neural-network-designer.md`](../ui-ux/neural-network-designer.md).

## Context

The first versions linked inputs and the output by themselves and kept every control in a side panel.
With two neurons and up to ten inputs it was not clear what was connected, or which neuron a control
belonged to.

## Decisions

### Nothing is linked by default

The owner's decision: the user makes every link, from x to an input and from an h to ŷ. With no
output wired there is no prediction, error or loss, and nothing to train on. A state saved before the
output wire was stored keeps the links it showed.

### One input per x column

Every neuron has one input per x column; what each takes is below. A link from another neuron replaces
the x on the input it enters. A neuron has one output, which may feed several inputs of several neurons; only a loop is refused. Built as proposed, not yet confirmed by the owner: the selected row feeds the diagram.

### Any x goes to any input

The owner's choice (2026-12-30): an input is a slot with its own weight, and takes any x or another
neuron's h, one at a time; several inputs may take the same x. **Connect all** gives each free input
the x of its own number. A neuron's graph moves every input of that neuron that takes its first
input's x. There is still one slot per x column: adding or removing a column adds or removes the slot
at that place, and inputs elsewhere that took a removed x are unlinked. A saved state without the
columns loads with each input on its own.

### An unlinked input is 0 and is drawn as a stub

It adds nothing to the sum, and its weight gets no gradient in training later; the weight is kept and
returns with the link. It is a short stub labelled 0. No faint or dashed line stands for a link
that is not there; an unwired output is a stub too.

### Data is edited in one table

The table is the only place for values, the number of inputs and the columns' labels. The side
panel's Data sliders were removed, so there is one way to change a number. Inputs are inserted
between columns and removed from a selected column, so there is no permanent button column.

### Only a gear opens a window

The x and y cells do not open the data table: the x cells are dragged and clicked to make links, and
a window over the canvas on a miss was in the way (the owner's choice). Their gears are the buttons,
also from the keyboard.

### What belongs to one neuron is in its popup

Name, a[·], its graph, weights and bias, opened from the neuron itself, so it is plain whose they are.
A single click only selects (the owner's choice), so that selecting and dragging do not cover the
drawing with a popup: it opens from the gear on the selected neuron, by double click or by keyboard.
The popup keeps apart the name (metadata, a label only), the hyperparameter a[·] and the trained
parameters. The side panel keeps the network's graph.

### A neuron can be let go

The owner's choice (2026-12-30): a second click on the selected neuron, or a click on the empty
canvas, selects none, and the network's graph then shows only ŷ and the target. The graph marks the
target y of the current row with its error, and for a neuron before the output draws ŷ without it
beside its share.

### The network's graph is a bare plane for now

The owner's choice (2026-12-30): its curves, target point, shares, legend and note were taken off, to
be rebuilt step by step; what is said of them here is history (git has the code).

### Each neuron and the network have a graph

Fixed axes from −5 to 5, so that a change of a weight or the bias visibly moves the line. The network
graph adds the selected neuron's own output and its share of ŷ (ŷ less ŷ with that output at 0).
The neuron's graph can be moved and zoomed, within limits and not kept across openings (the owner's
choice); the network's graph stays fixed.

There is no switch to turn a neuron off: removing it and disconnecting it cover that.

### A drag redraws only what moves

The drawing is rebuilt as a whole after a change. While a neuron is dragged, only its position and the
lines' paths are updated, at once on each pointer move (the browser delivers them once a frame), and
the canvas is its own compositor layer for the time of the drag.

A slider writes only the attributes and text that differ, in the drawing, the formulas and both
graphs, and saves when it is let go. It is not throttled: the browser sends one input event a frame,
and waiting for a frame callback added a frame of delay.
