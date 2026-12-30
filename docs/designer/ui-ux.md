# Neural network designer

`/lab/neural-network-designer/`: a desktop page for building a network of up to two neurons by hand
and watching what each number does. Decisions: [ADR 0003](../adr/0003-neural-network-designer.md).
Sources: [page](../../web/lab/neural-network-designer.md),
[script](../../web/assets/nn-designer.js), [styles](../../web/assets/nn-designer.css).

Two tabs: **Designer** (default) and **Theory**. The designer is kept in the browser
(`localStorage`, key `nnDesigner`) across reloads: the rows and the selected one, the inputs, the
neurons with their weights, biases, links, activation and place. **Reset** clears it: no neurons and
the three example rows. Stored data that cannot be read is ignored.

## Designer

Top to bottom: the box **Model of a neuron** (collapsed at first: a general diagram, the symbols, the
three kinds of numbers, the activation functions), the buttons **Add neuron** and **Remove neuron**,
**Connect all** and **Remove input links**, then the canvas with the formulas under it and the side
panel to its right.

### Training data

- A table of its own: one row per example, columns x₁ … xₙ and one target y.
- On the canvas the x of the selected row is a column of cells at the left edge. Clicking it opens
  and closes the table over the canvas.
- The table window casts a clear shadow, so that it reads as a popup, with a glow on the dark theme.
- The table edits like a spreadsheet: click a cell and type (x ±5, y ±10; a comma works too).
  **Tab**, **Enter** (down, with Shift up) and the arrows move between cells. No pasting of blocks.
- A vertical rule sets y apart from the x columns.
- Click a row number to select that row; editing a cell selects its row too.
- **+** before y adds an input column, **+** under the table adds a row (a copy of the selected one).
  **×** on a column header or beside a row number removes it; it shows on hover or keyboard focus,
  and always on touch screens. The × in the top right corner closes the window.
- The selected row feeds the diagram, and its y is compared with ŷ.

### Outputs

- A neuron's output is always called a (a₁, a₂ with two).
- At the right edge are the cells ŷ (orange) and y (purple). No output is wired at first: click an
  a and then ŷ, or drag from a to ŷ. Clicking the wire removes it; wiring another neuron moves it.
- With no output wired, ŷ, error and loss show a dash, the network graph is empty and the hint says
  what to do. Training, when it exists, must not run in that state.
- Clicking the y cell opens the table.
- Error and loss stand in the top right corner.

### Neurons and links

- A new neuron has one input per x column, weights 1.5 and −0.5 (further ones 0.5), bias −1 and
  ReLU. The first row is x₁ = 2, x₂ = 1, y = 1.
- There are 1 to 10 x columns (**Add input**, **Remove input**, for all neurons at once; a new
  column has x = 1, w = 0.5).
- Nothing is linked at first. Each x has a faint dashed line to its input of every neuron; clicking
  it makes the link, and a second click removes it. Without a link the weight counts as zero.
  **Connect all** and **Remove input links** do this to all of them; the link between neurons is not
  an input link and stays.
- A neuron has one output.
- Neurons are dragged with the mouse; clicking one selects it for the side panel.
- A link from the other neuron takes the place of the x on that input.
- Connect by clicking an output and then an input of the other neuron, or by dragging. There is one
  link at most; connecting again moves it. Self-links and loops are refused. The feeding neuron is
  placed on the left.
- Disconnect by clicking the link, or **Disconnect** in the panel.
- The network's output is that of the fed neuron, or else of the last one added.

### Canvas and formulas

x and y are dark purple (lighter on the dark theme). The weight and bias lines alternate between two
lengths, which keeps a box with many inputs narrow. Each neuron shows its activation function, its
inputs, its output, and its weights and bias as
lines ending in a knob under the box. error = ŷ − y and loss = (ŷ − y)². Under the canvas the same numbers are worked out: S and the activation of each
neuron in chain order, then ŷ = a, error and loss. Sigmoid results have 3 decimals, loss 4, the rest 2.

### Side panel

1. Two graphs, **Selected neuron** and **Network**, both live, −5 to 5 on each axis.
   - Selected neuron: its output against its first input.
   - Network: ŷ against the first x of the chain.
   - Other inputs stay at their values, said under the graph. A dot marks the current input.
   - On the network graph the selected neuron's piece: a thick stretch where its ReLU is above 0 or
     its Step gives 1, and a diamond at its bend or jump (Sigmoid: its midpoint, no stretch; None:
     nothing). A neuron outside the network is said to be not connected.
2. **Data**: x (±5) and y (±10) of the selected row. An input fed by the other neuron shows its
   source and no slider.
3. **Hyperparameters**: the activation function f.
4. **Parameters**: weights (±3) and bias (±5).

Sliders step by 0.1 and have − and + buttons.

### Fitting the window

- Two neurons never stay on top of each other: dropped or restored so, they are placed side by side.
- A canvas too narrow for the x cells, the neurons and the output cells shows the drawing scaled
  down. When it would be below 80% beside the side panel, the panel moves under the canvas.

## Theory

Numbered points, text only: Function, Linear dependency, Approximation, Neuron. A point is one
`<section>` with an `<h2>` inside `#nn-theory`; CSS numbers it. The owner decides the wording; the
Russian originals and candidate points are in [`../content/labs.md`](../content/labs.md).

## Not there yet

No training, no more than one output or y column, no more than two neurons, no neurons side by side feeding an output neuron,
no phone layout.

## Next steps

1. Parallel neurons plus an output neuron.
2. Training.
