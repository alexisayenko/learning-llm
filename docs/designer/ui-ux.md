# Neural network designer

`/lab/neural-network-designer/`: a desktop page for building a network of up to two neurons by hand
and watching what each number does. Decisions: [ADR 0003](../adr/0003-neural-network-designer.md).
Sources: [page](../../web/lab/neural-network-designer.md),
[script](../../web/assets/nn-designer.js), [styles](../../web/assets/nn-designer.css).

Two tabs: **Designer** (default) and **Theory**. Nothing is saved: a reload starts empty.

## Designer

Top to bottom: the box **Model of a neuron** (open at first: a general diagram, the symbols, the
three kinds of numbers, the activation functions), the buttons **Add neuron** and **Remove neuron**,
then the canvas with the formulas under it and the side panel to its right.

### Neurons and links

- A new neuron has inputs x₁ = 2 and x₂ = 1, weights 1.5 and −0.5, bias −1 and ReLU. The target y
  starts at 1.
- A neuron has 1 to 10 inputs (**Add input**, **Remove input**; an added one has x = 1, w = 0.5).
- Neurons are dragged with the mouse; clicking one selects it for the side panel.
- Connect by clicking an output and then an input of the other neuron, or by dragging. There is one
  link at most; connecting again moves it. Self-links and loops are refused. The feeding neuron is
  placed on the left.
- Disconnect by clicking the link, or **Disconnect** in the panel.
- The network's output is that of the fed neuron, or else of the last one added.

### Canvas and formulas

Each neuron shows its activation function, its inputs, its output, and its weights and bias as
lines ending in a knob under the box. The top right corner has ŷ, y, error = ŷ − y and
loss = (ŷ − y)². Under the canvas the same numbers are worked out: S and the activation of each
neuron in chain order, then error and loss. Sigmoid results have 3 decimals, loss 4, the rest 2.

### Side panel

1. Two graphs, **Selected neuron** and **Network**, both live, −5 to 5 on each axis.
   - Selected neuron: its output against its first input.
   - Network: ŷ against the first x of the chain.
   - Other inputs stay at their values, said under the graph. A dot marks the current input.
   - On the network graph the selected neuron's piece: a thick stretch where its ReLU is above 0 or
     its Step gives 1, and a diamond at its bend or jump (Sigmoid: its midpoint, no stretch; None:
     nothing). A neuron outside the network is said to be not connected.
2. **Data**: x (±5) and y (±10). An input fed by the other neuron shows its source and no slider.
3. **Hyperparameters**: the activation function f.
4. **Parameters**: weights (±3) and bias (±5).

Sliders step by 0.1 and have − and + buttons.

## Theory

Numbered points, text only: Function, Linear dependency, Approximation, Neuron. A point is one
`<section>` with an `<h2>` inside `#nn-theory`; CSS numbers it. The owner decides the wording; the
Russian originals and candidate points are in [`../content/labs.md`](../content/labs.md).

## Not there yet

No training, no more than two neurons, no neurons side by side feeding an output neuron, no saving,
no phone layout.

## Next steps

1. Parallel neurons plus an output neuron.
2. Training.
