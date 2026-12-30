# Neural network designer

<https://ai.isayenko.net/designer/>: a desktop page for building a network of up to three neurons by hand
and watching what each number does. Decisions: [ADR 0003](adr/0003-neural-network-designer.md)
(model and scope), [ADR 0004](adr/0004-neural-network-designer-editing.md) (wiring and editing),
[ADR 0005](adr/0005-neural-network-designer-themes.md) (themes and the theory's languages).
Sources: [page](../../designer/index.html),
[script](../../designer/nn-designer.js), [styles](../../designer/nn-designer.css).

A link back to the site's index page stands above the title. The frame (colours, type, headings)
comes from [`base.css`](../../designer/base.css), under the themes. Tests:
[`nn-designer.test.mjs`](../../designer/nn-designer.test.mjs), `npm test` in `site/`.

Two tabs: **Designer** (default) and **Theory**, with a **Theme** selector at the right of the tabs
(arrow keys move between the tabs). The designer is kept in the browser
(`localStorage`, key `nnDesigner`) across reloads: the rows and the selected one, the inputs, the
column labels, the neurons with their names, weights, biases, links, activation and place, and the
output wire. **Reset** clears it: no neurons and the three example rows. Stored data that cannot be read is ignored.

## Designer

Top to bottom: the box **Model of a neuron** (collapsed at first: a general diagram, the symbols, the
three kinds of numbers, the activation functions), the buttons **Add neuron** and **Remove neuron**,
**Connect all**, **Remove input links**, **Data table** and, a step apart, **Reset**; a one-line hint
(with no neuron it says to press Add neuron), then the
canvas with the formulas under it and, once there is a neuron, the side panel to its right. The hint
says what the next click does: which input takes the picked x, where an h may go, or that no ŷ is
wired yet (adding "Connect x cells to inputs" while none is connected).

### Training data

- A table of its own: one row per example, columns x₁ … xₙ for the inputs and y₁ … yₘ for
  the targets (y alone when there is one).
- On the canvas the x of the selected example is a column of cells at the left edge, the gear and "training data" above it (over the y cells the gear and "target", over the ŷ cells, a gap apart, "prediction")
  The gear shows only while its column is selected (a click on the cells or the caption; one selection
  at a time, neurons included; again or on the empty canvas lets go) or has the keyboard's focus.
  The example count ("example 3 of 12") stands under the x cells. A drag from an x cell makes
  a link; a click on it picks its x for the input clicked next (the cell gets a dashed outline).
- The table window casts a clear shadow, so that it reads as a popup, with a glow on the dark theme.
- The table edits like a spreadsheet: click a cell and type (x and y ±1000; a comma works too; past the
  limit the cell shows the limit at once).
  **Tab**, **Enter** (down, with Shift up) and the arrows move between cells. No pasting of blocks.
- A vertical rule sets the y columns apart from the x columns.
- A column, y included, can be given a label of up to 30 characters ("price", "distance"). It is a
  plate directly above its column, which widens or wraps it; the header stays x₁ … y. Click a plate,
  or a faint **+ label**, to type; Enter or leaving keeps it, Escape does not, empty removes it. Kept
  with the data; **Reset** clears it, and removing a column drops its label.
- **Data table** in the toolbar, or the gear above the x cells or above the y cells (also Enter or Space on it), opens and closes it. It is the only
  place where values, labels and the number of inputs are changed.
- Row numbers stand in a muted gutter without a header, a gap away from the data. A click on one
  selects the whole row, which also feeds the diagram, and only then is its red trash can shown; a
  second click lets go. Editing a cell chooses the row that feeds the diagram but selects nothing.
- There is no "+" column. Pointing at the line between two x columns, or after the last, shows a
  **+** that puts a new input there (on the lines of the y group, a new output); values, weights, links and labels of the later columns move on.
  It is also reached by **Tab**, and on touch screens it comes with the selected column.
- A click on an x header selects the whole column, and only then is its red trash can shown.
- A small **+** in the gutter, under the last row number, adds a row (a copy of the selected one). y columns are labelled
  and removed like x columns. The × in the top right corner
  closes the window.
- Text in the table is not selected by dragging over it; the cell being edited selects as usual.
- The selected example feeds the diagram, and each y is compared with its ŷ.

### Outputs

- A neuron's output is always called h (h₁, h₂, h₃ with several), its activation function a[·].
- There are 1 to 10 outputs, a y column each. At the right edge stands a row of cells per output:
  ŷ (yellow, "prediction") and, a gap apart, y (violet, "target"), numbered when there are several.
- No output is wired at first: click an h and then ŷ, or drag from h to ŷ. A neuron gives at most
  one ŷ and a ŷ takes one neuron, so neurons can stand side by side as separate outputs; wiring
  either again moves the wire, and a click on the wire removes it.
- An unwired ŷ and its error show a dash; the loss adds up the squared errors of the wired ones.
  With none wired the loss shows a dash too. Training, when it exists, must not run in that state.
- With a neuron on the canvas, the top right corner shows the loss, and the error when there is only
  one output.

### Neurons and links

- A new neuron has one input per x column, weights 1.5 and −0.5 (further ones 0.5), bias −1 and
  ReLU. The first row is x₁ = 2, x₂ = 1, y = 1.
- There are 1 to 10 x columns, added and removed in the table for all neurons at once; a new
  column has x = 1, w = 0.5.
- Nothing is linked at first. An unconnected input is a short stub at the neuron's edge, labelled
  0: it gives the neuron 0, whatever the data say, and its weight is kept. Any x goes to any input,
  one source per input, and the same x may feed several: drag an x cell to an input, or click the
  cell and then the input. A click on a stub, or a drop on the neuron's box, takes the x of the
  input's own number. A link is labelled with its source. A click on a link removes it. An unwired output is a short stub too.
  **Connect all** and **Remove input links** do all the inputs; links between neurons are not
  input links and stay.
- A neuron has one output.
- There are at most three neurons, numbered along the links: a feeding neuron before those it feeds.
- A weight or the bias is set on the drawing itself: a drag sideways on its knob, label or value
  (right is bigger, 4px a step of 0.1, the popup sliders' ranges), or the arrow keys on the focused
  knob. The cursor shows it (no box: that marks a place to connect to; the knob focused
  from the keyboard is filled and larger); the neuron does not move and becomes the selected one. The weight of an
  unconnected input cannot be set.
- Neurons are dragged with the mouse; clicking one only selects it. A second, unhurried click on the
  selected neuron, or a click on the empty canvas, leaves no neuron selected.
- A link from another neuron takes the place of the x on that input.
- Connect by clicking an output and then an input of another neuron, or by dragging. Any h goes to
  any input of any other neuron, so neurons can stand in series, in parallel or several into one.
  Self-links and loops, however long, are refused. A new link, also one that
  runs from right to left, moves no neuron. A link that would run behind a neuron goes over it; one that
  passes clear above or below it stays a plain curve.
- Disconnect by clicking the link.
- The network's output is the neuron wired to ŷ.
- **Remove neuron** removes the selected one, or the last when none is selected.
- While a neuron is dragged only it and its lines are redrawn; a moving slider rewrites only what
  changes and is saved when let go.

### Neuron popup

- Each neuron's name stands above its box: **neuron 1**, **neuron 2** unless renamed.
- Above its box, on the left, the selected neuron shows a gear (a thin outline, in the SVG itself)
  before its name, with a larger hit area on touch
  screens. A click on the gear, a double click on the neuron, or Enter (or Space) on the focused
  neuron opens a popup beside it: on top the gear mark, the name (up to 20 characters, only a label; read-only until the
  pencil beside it is pressed, then Enter or leaving keeps it and Escape does not)
  and ×; below, **Hyperparameters** (a[·]) and **Parameters** (weights ±3 and bias ±5; sliders step by
  0.1 and have − and + buttons) with the neuron's graph to their right, under them where
  narrow. The weight of an unconnected input is disabled. Changes show at once; it scrolls inside
  only when the window is too low. The ×, Escape or a press outside closes it. Escape closes the data table too,
  wherever the focus is; while a name or a column label is being typed, the first Escape only drops it.
  Text in either popup is not selected by dragging, except in the field being typed in.

### Canvas and formulas

x and y are violet (the palette is per theme, below). The weight and bias lines alternate between two
lengths, which keeps a box with many inputs narrow. Each neuron shows its name, its activation
function (a[·]), its inputs, its output (h), and its weights and bias as
lines ending in a knob under the box. error = ŷ − y and loss = (ŷ − y)². On the canvas a thin dashed line sets off the input column, captioned "inputs", and another the
output cells, "computed ŷ · given y". A line under the canvas says what the colours mean: violet for
the given data (x, y), yellow for what the network computed (h, ŷ). Under that, in small type, the same numbers are worked out, a group
to a neuron and one to the outputs, side by side where they fit, the lines of a group aligned at "=";
an output without a source has no lines, and with none wired there is no loss line. With several
neurons the selected one's group is outlined like its box, and a click on a group selects its neuron.
A neuron's group holds S and h = a[S], in chain order; the outputs' group, on a row of its own under
them, holds ŷ = h and error for each wired output, then the loss. Sigmoid results have 3 decimals, loss 4, the rest 2.

### Graphs

Both start at −5 to 5 on each axis, with the first input across.

- **Selected neuron**, in the neuron popup, without a heading: the neuron's output, live; a dot marks
  the current input, and the other inputs stay at their values, said under the graph. With two or more
  inputs it also shows one of them (x₂; hovering or focusing a later weight picks that one): a dashed
  curve with that input at 0, and at the current point the step between the two, labelled w₂·x₂ with no
  activation and Δh with one (w₂·x₂ then stands under the graph). An unconnected input is said to
  shift nothing. What its first input takes in every row (x₁, or the h of the neuron feeding it) is a violet dot
  on the x axis, where within ±5; the selected example's is larger, with its value and a thin guide up to the line. A click (or
  Enter) on a dot selects that row.
- The popup's name field and dropdown have a bottom line only, no box.
- The popup's graph is moved by dragging and zoomed by the wheel or a pinch about the pointer: half
  of the range in sight stays between 1 and 50, its centre within ±50. A double click or **Reset
  view** goes back to ±5, as does opening the popup again. The grid, end numbers, lines and row marks
  follow the range and are cut off at its edges; the wheel over the graph scrolls nothing.
- **Network**, the side panel: for now a bare plane, x₁ across and ŷ up: grid, axes and end numbers,
  no curve, point, legend or note; to be built up again step by step (owner). It is moved, zoomed and
  reset like the popup's graph, within the same limits.
  Under it stands the scale and the range shown ("×1.0, −5 … 5"; x and y apart once moved). Zoom and
  place are kept across reloads with the rest; **Reset view** and **Reset** return to ±5.

### Fitting the window

- The designer takes the whole window width. The canvas is 78% of the window's height (taller when
  the inputs, outputs or neurons need it).
- The network graph beside it is small: 18% of the row, at least 200px, and no more than 34% of the
  window's height unless that minimum asks for it. A click on it, or the button in its corner,
  enlarges it over the page to about twice that, nothing moving; a press anywhere else, Escape or the
  button shrinks it back. Dragging and zooming work in both sizes.
- Neurons never stay on top of each other. One dropped onto or against another moves to the nearest
  free place; restored or squeezed by a narrower window so, they are placed side by side. A neuron
  that is not being dragged never moves otherwise: adding one or linking leaves the others in place.
- A canvas too narrow for the x cells, the neurons and the output cells shows the drawing scaled
  down. When it would be below 80% beside the side panel, the panel moves under the canvas, centred.

## Themes

Four, on one layout; a theme changes only colours, type, line weight and button chrome, the whole
page included. In all of them violet is given data and yellow (amber where the ground is light)
computed. The three new ones have one fixed palette each, AA on its own ground.

- **Original** (default): the page as it was, following the system's light or dark. On the light
  ground, yellow text is darkened for AA; wires, lines and point fills keep the bright yellow.
- **Academic**: a textbook page. White, STIX Two Text, italic variables, hairline black rules, text
  buttons in small caps, figure captions numbered 1 to 4 (model, network, its plane, the popup's
  graph).
- **Friendly**: warm, round, larger; Nunito.
- **Professional**: a developer's tool. Dark navy, Inter with JetBrains Mono for values and formulas,
  compact filled buttons, a dotted grid.

The theme and the Theory language are kept in `localStorage` under `nnDesignerPrefs`, apart from the
network, so **Reset** leaves them. A theme's fonts are fetched only once it is chosen.

## Theory

Numbered points, text only: Function, Linear dependency, Approximation, Neuron, Several outputs.
An **En** / **Ru** switch, in this tab only, picks the language. A point is one `<section>` with an
`<h2>` in each language's block inside `#nn-theory` (the Russian ones have class `nn-ru`); CSS
numbers it. The owner decides the wording; the Russian originals and candidate points are in
[`definitions.md`](definitions.md).

## Not there yet

No training, no more than three neurons, no keyboard way to link an x cell, no phone layout; the
network graph has no curve yet.

## Next steps

1. Training.
