# Neural network

Part 2 of [How we build an LLM from scratch](README.md).

From chapter 10 on the models compute instead of count: a formula
with learned parameters replaces the table. Chapter 10 gives the
idea; chapter 11 builds the first, naive training loop; chapter
12 teaches one neuron to step in the right direction; chapter 13
gives the neuron its bend, the activation function; chapter 14
puts several neurons side by side in a layer and fits a path the
reader draws.

## 10. From a table to a function

This chapter opens the neural-network part. Nothing in it is
built yet — it gives the idea only, in the words the next
chapters will use.

**Idea.** A *function* is a rule that gives each input exactly
one output. Picture two axes, X and Y, and a straight line drawn
on the plane. Pick any `x`, go up to the line, read off `y`: one
`x`, one `y`. The rule for a line is

```text
y = kx + b
```

where `k` is the *slope* — how steeply the line climbs — and `b`
is where the line crosses the Y axis. With `k = 2` and `b = 1`:
`x = 0` gives `y = 1`, `x = 3` gives `y = 7`.

Move `k` and the line turns around the point where it crosses the
Y axis; move `b` and the whole line slides up or down, keeping
its slope.

<!-- widget: line -->
*Interactive figure — set `k` and `b` with two sliders and watch the line: [open it on the live page](https://ai.isayenko.net/llm/neural-network/#widget-line).*

Two things to get exactly right:

- **A vertical line is not a function.** It has one `x` and many
  `y`, so "the output for this input" has no single answer.
  `y = kx + b` describes every straight line except the vertical
  ones.
- **A function does not need a formula.** Take any set of
  `(x, y)` pairs. It is a function as long as no `x` appears
  twice with different `y`. Then it can always be written as a
  plain lookup table — `x` in the left column, `y` in the right.
  A neat formula that gives the same pairs is not guaranteed.

**Why.** The count table of chapters 6 and 9 is exactly such a
lookup-table function. The input is the context (one token for
the bigram model, `n - 1` tokens for an n-gram); the output is a
probability distribution over the next token. One context, one
distribution.

Its weakness is the wall of chapter 9: a lookup table has an
answer only for the inputs written in it. For a context it never
saw it knows nothing, and rows share nothing with each other. A
formula has no such gap: `y = kx + b` gives an answer for every
`x`, including ones nobody tried before, and nearby inputs give
nearby outputs.

**The step.** A neural network replaces the table with a formula.
The formula is built from many `y = kx + b` pieces, with a simple
bend between them — the subsection below shows why that is
enough. Nobody writes the `k` and `b` values by hand: they start
as random numbers and are found by *training*, which keeps
changing them to push the loss of chapter 7 down.

Those numbers are the *parameters* — "the model" in the strict
sense of the section above, in place of the counts. The industry
names: `k` is a *weight*, `b` is a *bias*.

**Here.** This chapter has no code of its own; it gives the
words. The next ones build on them. Chapter 11 runs two commands,
`fit-line` and `fit-sine`, that search for the numbers of a line
and of a chain of segments. Chapter 12 trains one neuron in a
single hand-written file,
[`hello-neuron.cs`](../../llm/neural/hello-neuron.cs). Chapters 13
and 14 add interactive figures: one neuron with a bend, then a
layer of them. A network trained on text is still ahead
(["What comes next"](#what-comes-next)).

**Real LLMs.** The same thing at scale: one very large formula
with billions of weights and biases, all found by training.

### From one line to any curve

A line is a very simple object. Still, a complicated path can be
drawn as a chain of straight segments joined end to end — a
*polygonal chain*.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#1f77b4, #d62728"}}}}%%
xychart-beta
    title "A smooth curve and a chain of 4 segments"
    x-axis "x" [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8]
    y-axis "y" 0 --> 18
    line [0, 3.75, 7, 9.75, 12, 13.75, 15, 15.75, 16, 15.75, 15, 13.75, 12, 9.75, 7, 3.75, 0]
    line [0, 3, 6, 9, 12, 13, 14, 15, 16, 15, 14, 13, 12, 9, 6, 3, 0]
```

The blue line is the smooth curve; the red line is the chain. The
knots are at `x` = 0, 2, 4, 6 and 8, where the red chain touches
the blue curve.

A *knot* is a point where two neighbouring segments of the chain
meet — the place where the line bends. The two ends of the chain
count as knots too, so a chain of `N` segments has `N + 1` knots:
here 4 segments and 5 knots, at `x` = 0, 2, 4, 6 and 8. "Knot" is
the standard term for piecewise functions and splines; for a
polygonal chain the same point is also called a *vertex*.

The chain touches the curve at its knots and runs straight
between them.

With enough segments the chain comes as close to the curve as you
like. It is exact only when the path is already made of straight
pieces. The standard names: seen as a function, the chain is a
*piecewise linear function*; the technique is *piecewise linear
approximation*.

Two limits. The curve must be continuous — no jumps. And for a
function the chain always moves left to right and never turns
back, because each `x` has only one `y`.

This is what a neural network does. Each neuron is one
`y = kx + b` followed by a bend — a kink where the line changes
direction. One neuron gives one bend, and one bend is one inner
knot of the chain. The network adds such pieces up into a
polygonal chain that fits the data. More neurons give more
segments and a closer fit; this is the idea behind the *universal
approximation theorem*. Without the bend, many lines added
together are still just one line.

The standard name for the bend is an *activation function*; the
simplest one, ReLU, is `max(0, x)`.
[Chapter 13](#13-the-activation-function-one-neuron-draws-a-hinge)
looks at it closely, on one neuron.

### Finding k and b: the simplest training

Imagine a line on the plane whose formula we do not know. We can
only read points off it.

```mermaid
xychart-beta
    title "y = 2x + 3"
    x-axis "x" [-2, -1, 0, 1, 2, 3]
    y-axis "y" -2 --> 10
    line [-1, 1, 3, 5, 7, 9]
```

The shape of the answer is known: `y = kx + b` describes every
non-vertical line. Unknown are the two numbers `k` and `b` for
*this* line. Finding them is called *fitting*, and it is the same
thing as training: the points are the training data, `k` and `b`
are the parameters.

The naive way is *brute-force search* (also *exhaustive search*
or *grid search*): try every pair. With `k` and `b` each going
from -5 to 5 in whole steps that is 11 x 11 = 121 pairs. Keep the
one that fits best.

"Fits best" must be a number. For each pair, compute the
predicted `y` at every known point, subtract it from the real
`y`, square the difference, and add the squares up. That number is the
loss of chapter 7 in a new form: 0 means a perfect fit. Divided
by the number of points it has a standard name, the *mean squared
error*. On the points `x = 0, 1, 2` (real `y = 3, 5, 7`):

| `k` | `b` | predicted `y` | differences | loss |
|----:|----:|---------------|-------------|-----:|
| 0   | 0   | 0, 0, 0       | 3, 5, 7     | 83   |
| 2   | 0   | 0, 2, 4       | 3, 3, 3     | 27   |
| 1   | 3   | 3, 4, 5       | 0, 1, 2     | 5    |
| 2   | 3   | 3, 5, 7       | 0, 0, 0     | 0    |

An honest note: for one exact line no search is needed — two
points are enough to compute `k` and `b` directly. Search matters
because real data is noisy and real models are not one line.

**The wall.** Brute force works for 2 parameters. With 100
candidate values per parameter, 2 parameters take 10,000 tries;
10 parameters take 100^10 = 10^20. A real network has thousands
to billions of parameters — impossible. So instead of trying
everything, we need to know in which direction to nudge each
parameter to make the loss smaller. That is *gradient descent*;
[chapter 12](#12-hello-neuron-learn-in-the-right-direction)
does it by hand for one neuron.

### A more complex path: many lines, many numbers

Now a harder path: a sine wave, `y = sin(x)` for `x` from 0 to
2π. No single `y = kx + b` fits it. So we give up smoothness and
draw it as a polygonal chain, as in "From one line to any curve"
above. The x-axis labels are in degrees (360 degrees = 2π) to
keep them short.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#1f77b4, #d62728"}}}}%%
xychart-beta
    title "A sine wave and a chain of 8 segments"
    x-axis "x, degrees" [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345, 360]
    y-axis "y" -1.2 --> 1.2
    line [0, 0.26, 0.5, 0.71, 0.87, 0.97, 1, 0.97, 0.87, 0.71, 0.5, 0.26, 0, -0.26, -0.5, -0.71, -0.87, -0.97, -1, -0.97, -0.87, -0.71, -0.5, -0.26, 0]
    line [0, 0.24, 0.47, 0.71, 0.8, 0.9, 1, 0.9, 0.8, 0.71, 0.47, 0.24, 0, -0.24, -0.47, -0.71, -0.8, -0.9, -1, -0.9, -0.8, -0.71, -0.47, -0.24, 0]
```

The blue line is the sine wave; the red line is the chain. Its 9
knots are every 45 degrees, at `x` = 0, 45, 90, … 360, where the
red chain touches the blue curve.

Each segment is its own line, so it needs its own `k` and `b`
(here `x` is in radians, as in `sin(x)`):

| segment, degrees | `k`   | `b`   |
|------------------|------:|------:|
| 0 to 45          | 0.90  | 0.00  |
| 45 to 90         | 0.37  | 0.41  |
| 90 to 135        | -0.37 | 1.59  |
| 135 to 180       | -0.90 | 2.83  |
| 180 to 225       | -0.90 | 2.83  |
| 225 to 270       | -0.37 | 0.76  |
| 270 to 315       | 0.37  | -2.76 |
| 315 to 360       | 0.90  | -5.66 |

Two rows match by luck: the sine wave is symmetric around 180
degrees, so the chain does not bend at that knot. In general
every segment has its own pair: 8 segments are 16 numbers to
find, `N` segments are `2N`. More segments give a closer fit and
more parameters. This is why real models have so many of them.

It also makes the wall above concrete. Brute force over 16
numbers with 100 candidate values each is 100^16 = 10^32 tries —
hopeless already, for one small wave. Hence gradient descent
([chapter 12](#12-hello-neuron-learn-in-the-right-direction)).

An honest note: a neural network does not store the segments as
"if `x` is in this range, use this line". It writes the whole
chain as one formula, shown next.

### One formula for the whole chain

So far the chain is 8 separate lines, each with its own `k` and
`b` — 16 numbers — and each valid only on its own stretch of `x`.
Two observations make this simpler.

**Fewer free numbers.** The segments are not independent: each
must start where the previous one ends. With the knot positions
fixed, the heights of the 9 knots decide the whole chain. That is
9 numbers, not 16.

**One formula instead of 8.** Take a *bent line*, `max(0, x - a)`:
it is zero up to `x = a` and rises straight after it. Add several
bent lines, each starting at one knot and each multiplied by its
own number:

`y = b + c1*max(0, x - x1) + c2*max(0, x - x2) + ...`

Left of its knot a term adds nothing; right of it, it changes the
slope by its `c`. Take the 4-segment chain of the first chart:
knots (0, 0), (2, 12), (4, 16), (6, 12), (8, 0), slopes 6, 2, -2,
-6. The slope starts at 6 and drops by 4 at each inner knot:

`y = 6*max(0, x) - 4*max(0, x - 2) - 4*max(0, x - 4) - 4*max(0, x - 6)`

Check at `x = 3`: 6*3 - 4*1 = 14, halfway between 12 and 16. At
`x = 7`: 6*7 - 4*5 - 4*3 - 4*1 = 42 - 20 - 12 - 4 = 6, halfway
between 12 and 0. One formula, valid for every `x` from 0 to 8.

**The names.** `max(0, x)` is ReLU. Each term is one neuron, and
the sum is a neural network with one *hidden layer* — a row of
neurons side by side, whose outputs are added up. Its parameters
are the knot positions and the multipliers, and they are found by
training, not by hand.
[Chapter 14](#14-a-layer-many-hinges-make-a-polygonal-line)
builds it and fits it to a path you draw.

**The wall again.** Even 9 numbers with 100 candidate values each
are 100^9 = 10^18 tries. Fewer parameters do not save brute
force; the search itself has to become smarter. That is gradient
descent ([chapter 12](#12-hello-neuron-learn-in-the-right-direction)).

## 11. The training loop: let the program search

**Idea.** Finding `k` and `b` by hand is tiresome. So we do not
do it by hand. We write a loop and let the program try thousands
of times, until the numbers are "more or less close". The loop is
four steps:

1. **Try** — change the parameters a little.
2. **Measure** — compute the loss.
3. **Keep or undo** — keep the change if the loss went down,
   otherwise put the old value back.
4. **Repeat.**

This is a *training loop*. One pass through it is an *iteration*
(or a *step*).

**Why.** Every neural network, including a real LLM, is trained
by a loop of this shape. Only step 1 gets smarter later. This
chapter builds the loop in its most naive form, to see that it
works — and exactly where it stops working.

**In plain words.** The standard terms, each one a plain idea:

- *Mean squared error* (MSE) — the loss used here. For every
  training point take real `y` minus predicted `y`, square it,
  and average the squares. 0 means a perfect fit. The table in
  chapter 10 showed the sums 83, 27, 5, 0; divided by the 3
  points they are the MSE.
- *Tolerance* — how small the loss must get before we call it
  good enough and stop.
- *Convergence* — the loss has stopped changing much; the search
  has settled. A run *converged* when it reached the tolerance.
  Here the tolerance decides "settled enough"; chapter 12 has no
  tolerance and shows the same thing in the numbers themselves
  (see "How many epochs are enough?").
- *Grid search* (brute force) — try every combination on a
  regular grid of values.
- *Random search* — try random changes. The kind built here
  keeps a change only when it helps, never accepts a worse loss,
  and so only ever walks downhill. Its standard name is *hill
  climbing* (the name comes from maximizing a score; minimizing
  a loss is the same walk turned upside down).

**"More or less close" is the real standard.** Training does not
stop when the loss is zero. It stops when the loss is small
enough, or when the budget of iterations runs out. For the real
models zero is never reached, and nobody waits for it.

**Here.** The loss is `MeanSquaredError.Of` in
[`MeanSquaredError.cs`](../../llm/LearningLlm/MeanSquaredError.cs).
The two formulas of chapter 10 are
[`LineModel.cs`](../../llm/LearningLlm/LineModel.cs)
(`y = kx + b`) and
[`ChainModel.cs`](../../llm/LearningLlm/ChainModel.cs) (the sum of
bent lines, with the knots fixed). Two commands run the search,
with no input file — the training points are computed:

```text
dotnet run --project llm/LearningLlm -- fit-line --method grid
dotnet run --project llm/LearningLlm -- fit-line
dotnet run --project llm/LearningLlm -- fit-sine
```

`fit-line` also takes `--steps N` (the most iterations),
`--seed S` and `--tolerance T`; `fit-sine` takes the same and
`--segments N`.

### Search 1: try every pair

The training data is the 6 points of the chart in chapter 10:
`y = 2x + 3` at `x` = -2 … 3. The search does not know the 2 and
the 3; it sees only the points.

Grid search
([`GridSearch.cs`](../../llm/LearningLlm/GridSearch.cs)) tries every
whole `k` and `b` from -5 to 5:

```text
Method:          grid search, k and b from -5 to 5 in steps of 1
Tries:           121
Best:            k = 2, b = 3
Loss:            0.000000
```

121 tries and an exact answer — but only because the true values
happen to lie on the grid. With `k = 2.4` no whole number is
right, and a finer grid costs more tries: steps of 0.5 are 441
pairs, steps of 0.01 are about a million. And this is 2
parameters. The wall of chapter 10 is unchanged.

### Search 2: nudge, and keep what helps

Hill climbing
([`HillClimbing.cs`](../../llm/LearningLlm/HillClimbing.cs)) starts
from `k = 0`, `b = 0`. Each iteration picks ONE parameter at
random and moves it by a random amount between -0.1 and +0.1 — a
*nudge*. The whole of training is this loop (`Minimize`, slightly
shortened):

```csharp
while (best > options.Tolerance && iteration < options.MaxIterations)
{
    iteration++;

    var index = random.Next(parameters.Length);
    var before = parameters[index];

    parameters[index] += (random.NextDouble() * 2 - 1) * options.StepSize;

    var candidate = loss(parameters);

    if (candidate < best)
        best = candidate;
    else
        parameters[index] = before;
}
```

Try, measure, keep or undo, repeat. The loop knows nothing about
lines: it gets an array of numbers and a function that returns
the loss. The random numbers come from a seed, so the same seed
gives the same run (chapter 8).

On the line, with tolerance 0.0001:

```text
Stopped:         converged: the loss reached the tolerance 0.0001
Iterations:      256
Nudges kept:     108 (42.2%); the rest were undone
Found:           k = 2.0015, b = 2.9922
Final loss:      0.000056
```

| iteration | loss |
|----------:|-----:|
| 0         | 27.666667 |
| 50        | 16.469631 |
| 100       | 6.300069 |
| 150       | 1.617797 |
| 200       | 0.427489 |
| 225       | 0.007577 |
| 250       | 0.000157 |
| 256       | 0.000056 |

```mermaid
xychart-beta
    title "Hill climbing on y = 2x + 3: loss by iteration"
    x-axis "iteration" [0, 25, 50, 75, 100, 125, 150, 175, 200, 225, 250]
    y-axis "loss" 0 --> 28
    line [27.67, 21.9, 16.47, 11.42, 6.3, 4.0, 1.62, 0.95, 0.43, 0.01, 0]
```

Not `k = 2`, `b = 3` — but `2.0015` and `2.9922`. More or less
close, and no grid needed. Nearly half of the nudges helped,
because far from the answer almost any step in the right
direction lowers the loss. Close to the answer that changes: run
it with `--tolerance 0` and it uses all 10,000 iterations, keeps
only 123 of them (1.2%), and reaches loss 0.000000 to six
decimals.

### The same loop on the sine wave

Now the harder path of chapter 10. The model is the chain
formula:

`y = b + c1*max(0, x - a1) + c2*max(0, x - a2) + ...`

The knot positions `a` are fixed, every 45 degrees. The learned
parameters are `b` and the 8 multipliers `c` — 9 numbers, all
starting at 0. The training data is `sin(x)` every 5 degrees, 73
points. The loop is the same `Minimize`, not one line changed
([`FitSineStep.cs`](../../llm/LearningLlm/FitSineStep.cs)).

```text
Iteration        Loss
        0    0.493151
    20000    0.023746
    40000    0.017318
    60000    0.013578
    80000    0.012172
   100000    0.010656
   113510    0.009998

Stopped:         converged: the loss reached the tolerance 0.01
Iterations:      113510
Nudges kept:     2576 (2.3%); the rest were undone

Final loss:      0.009998  (fitted by the search)
Hand-made chain: 0.001522  (same knots, heights taken from the curve)
Flat line y = 0: 0.493151  (the starting point)
```

It works: starting from a flat line, the program found a chain
that follows the wave, with nobody telling it what a sine is. A
loss of 0.01 means the chain is off by about 0.1 on average, on a
wave that goes from -1 to 1.

But compare the cost. The line took 256 iterations. The sine took
113,510, and only 1 nudge in 44 was kept.

**An honest result.** The hand-made chain of chapter 10 puts its
knots on the curve. That is not the best possible fit: such a
chain cuts the corners and always stays inside the bends, so a
chain that pokes a little outside them is closer on average. A
search should therefore beat the hand-made one. Ours does — but
late:

| iterations | fitted loss | against hand-made 0.001522 |
|-----------:|------------:|----------------------------|
| 20,000     | 0.023746    | 16 times worse |
| 200,000    | 0.007226    | 5 times worse |
| 1,000,000  | 0.003062    | 2 times worse |
| 3,500,000  | 0.001550    | about equal |
| 5,000,000  | 0.001236    | better |

(Run with `--steps 5000000 --tolerance 0`; about 20 seconds.) By
then only 0.4% of the nudges are kept: of every 280 tries, 279
are thrown away.

### The limit: most tries are wasted

Why so slow? Look at what one multiplier `c` does: it turns the
whole chain to the right of its knot. Nudge `c1` and every point
after the first knot moves. A change that helps near the start
hurts further along, so the loss goes up and the nudge is undone.
To really improve, several parameters must move together, each by
the right amount — and the loop moves one at a time, blindly.

It gets worse as the parameters grow. More segments should mean a
closer fit, and for the hand-made chain they do. The search
barely notices (20,000 iterations each):

| segments | parameters | fitted loss | hand-made loss |
|---------:|-----------:|------------:|---------------:|
| 4        | 5          | 0.030159    | 0.022452       |
| 8        | 9          | 0.023746    | 0.001522       |
| 16       | 17         | 0.020949    | 0.000097       |
| 32       | 33         | 0.013020    | 0.000006       |

The better chain exists; the random nudges cannot find it in
time. With a million parameters they never would.

The fix is to stop guessing. For every parameter one can
*compute* which way to nudge it, and how strongly, so that the
loss goes down — and then nudge all of them at once. That
computed direction is the *gradient*, and the loop that uses it
is *gradient descent*
([chapter 12](#12-hello-neuron-learn-in-the-right-direction)). The loop
stays: try, measure, repeat. Only "try at random, then keep or
undo" becomes "step where the loss falls".

**Real LLMs.** The same loop, run for millions of iterations
over billions of parameters, each iteration measuring the loss on
a small batch of text. Always gradient descent, never random
nudges. And it stops the same way: when the loss is low enough or
the budget is spent — never at zero.

### What we have just built is a neural network

Nothing new is needed to call it that. Each piece already has a
standard name:

| What we did | Standard name |
|-------------|---------------|
| `kx + b` followed by the bend `max(0, ...)` | a *neuron* |
| `k` | a *weight* |
| `b` | a *bias* |
| all the `k` and `b` together | the *parameters* |
| the bend `max(0, ...)` | the *activation function* (here ReLU) |
| the sum of bent lines | a *neural network* with one hidden layer |
| finding the numbers with the loop | *training* |
| the number that says how wrong we are | the *loss* |
| the numbers the loop ends with | the *trained model*, "the weights" |

Training itself is split into roles — who keeps the weights, who
adjusts them — in
[chapter 12](#who-adjusts-the-weights).

Three points to get exactly right:

- **A line alone is not yet a neuron** in the useful sense.
  Without the bend, any sum of lines is still one line. Fitting
  one plain line, as `fit-line` does, has its own name: *linear
  regression*. The sine chain — a sum of bent lines — is a real
  neural network. In our formula each neuron is
  `max(0, x - a)`: weight 1 and bias `-a`, fixed by hand; the
  multipliers `c` are the weights of the output, and they are
  what the loop learned.
- **"The weights" is loose talk.** People say it for all the
  parameters, biases included.
- **The numbers alone are not the network.** Our commands only
  print the fitted numbers. If we saved them to a file, that
  would be a *weights file* (a *checkpoint*) — but 9 numbers
  mean nothing without the formula they go into. A neural
  network is the *architecture* — the shape of the formula: how
  many neurons, how they are connected — plus the weights. This
  is the same split as in
  ["What exactly is 'the model'?"](n-gram-language-model.md#what-exactly-is-the-model)
  in Part 1.

Our neuron has one input, `x`. A real neuron takes many inputs,
`k1*x1 + k2*x2 + ... + b`, and a network has many neurons — which
is why a later step is a type that holds many numbers at once
([task-0003](../tasks/task-0003.md)).

## 12. Hello, neuron: learn in the right direction

**Idea.** Chapter 11 guessed a nudge and undid it when it did not
help. Here we stop guessing. After every prediction we look at
how wrong it was, and move each number the way that makes it less
wrong. Nothing is ever undone.

**Why.** This is the step chapter 11 pointed to. We do it by hand
first, on the smallest case there is, to see that the "right
direction" is plain reasoning and not magic.

**The setup.** Two training points from `y = 2x + 3`: (0, 3) and
(1, 5). One neuron without a bend, `y = kx + b`. Both numbers
start at 0, and a loop has to find them. In the code k is
`Weight` and b is `Bias`.

**Here.** One hand-written file,
[`hello-neuron.cs`](../../llm/neural/hello-neuron.cs), outside the
main solution:

```text
dotnet run llm/neural/hello-neuron.cs -- 1000
```

The number after `--` is how many epochs to train; the program
reads it into `epochsCount`. (An epoch is one full pass over the
training data — more on it below.)

It is a .NET 10 *file-based program*: one `.cs` file, no project
file. Its first line, `#:property PublishAot=false`, turns off
native compilation, so it builds without downloading packages.

### What we have here is one neuron

Exactly one, the simplest possible:

```mermaid
flowchart LR
    x(["x (input)"]) -- "weight k" --> n(("Σ<br/>k·x + b")) --> y(["y (output)"])
```

This is the usual way to draw it. The circle is the neuron, and
the Σ in it stands for the weighted sum it computes. An arrow in
is an input, with its weight written on the arrow; the arrow out
is the output. Squares appear in bigger diagrams, where one box
stands for a whole layer of neurons.

**So what is a neuron? A function.** A small one, with adjustable
numbers inside. It takes its inputs, multiplies each by a weight,
adds them up together with a bias and returns the result. With
one input that is `y = k*x + b`; most texts write the weight as
`w`: `y = w*x + b`.

`k` and `b` are *parameters*, not inputs. The caller passes `x`;
`k` and `b` are the neuron's own numbers, and training is the
search for their values.

In a real network the sum then goes through a fixed bend, the
activation function of chapter 10 — for example "negative becomes
zero": `y = f(k*x + b)`. Ours has none yet;
[chapter 13](#13-the-activation-function-one-neuron-draws-a-hinge)
adds it. And a neural network
is many such functions feeding into each other: one big function
with many adjustable numbers.

**Why is it called a neuron?** The name is historical. In 1943
Warren McCulloch and Walter Pitts proposed a simplified
mathematical model of a brain cell: it adds up the signals coming
in and "fires" — sends a signal on — if the total passes a
threshold. Rosenblatt's perceptron, below, made that model
trainable. The picture behind the words:

| In the brain cell | In the model |
|---|---|
| dendrites, which bring signals in | the inputs |
| synapses, connections of different strength | the weights |
| the cell deciding whether to fire | the sum, and the bend after it |
| the axon, which carries the signal on | the output |

The analogy does not go far. Real neurons send spikes whose
timing matters, run on complex chemistry, and do not learn by
anything like the adjust rule of this chapter. Researchers often
say *unit* instead. In essence a neuron is a function, and a
network is functions put together into one bigger function.

Ours, then:

- one input, `x`;
- one weight, `k`, on the connection from the input;
- one bias, `b`, inside the neuron;
- no bend (no activation function), so it is a *linear* neuron
  and can only ever draw a straight line;
- two parameters in total.

The `Neuron` class *is* the neuron: it holds `Weight` and `Bias`,
and `Predict` computes its output. `Optimizer.AdjustWeights` is
how it learns, and `Train` is the training loop around both.

The program got here in three refactoring steps. The first version
kept k and b as loose variables in `Main`.

1. k and b moved into a `Neuron` class, together with the rule
   that changes them. That is what makes it possible to have many
   neurons later ([task-0005](../tasks/task-0005.md)).
2. The adjusting moved out of the neuron into a separate
   `Optimizer` class. Now the neuron only holds its weights and
   computes the output. Why is explained in "Who adjusts the
   weights?" below.
3. The loop moved out of `Main` into a `Train` method. Now `Main`
   reads as three steps: create the neuron, train it, print the
   result. `Train` is the training loop of chapter 11.

### Is a neuron a perceptron?

Almost. A perceptron is one specific kind of neuron; "neuron" is
the general term.

- **Neuron.** A weighted sum plus a bias, followed by any
  activation function — or by none, like ours.
- **Perceptron** (Frank Rosenblatt, 1958). A weighted sum plus a
  bias, followed by a step: the output is 1 if the sum is above
  zero, else 0. It answers yes/no questions and has its own
  learning rule, very close to our two update lines.
- **Multilayer perceptron (MLP).** Layers of neurons with smooth
  bends. The name is historical: they are not strict
  perceptrons. We build one in
  [task-0005](../tasks/task-0005.md).

Our program — a linear neuron trained with the delta rule — is
historically closest to ADALINE (Widrow and Hoff, 1960), the
perceptron's sibling.

### The loop: predict, compare, adjust

The whole of training is the `Train` method. `Main` calls it as
`Train(neuron, epochsCount, trainingData)`:

```csharp
private static void Train(Neuron neuron, int epochsCount, double[,] trainingData)
{
  for (int i = 0; i < epochsCount; i++)
  {
    for (int p = 0; p < trainingData.GetLength(0); p++)
    {
      var x = trainingData[p, 0];
      var expected = trainingData[p, 1];
      var output = neuron.Predict(x);
      Optimizer.AdjustWeights(x, expected, output, neuron);
    }
  }
}
```

and the two methods that they call, one in `Neuron` and one in
`Optimizer`:

```csharp
// in Neuron
public double Predict(double x)
{
  return Weight * x + Bias;
}

// in Optimizer
public static void AdjustWeights(double x, double expected, double output, Neuron neuron)
{
  var error = expected - output;
  neuron.Bias += LearningRate * error;
  neuron.Weight += LearningRate * error * x;
}
```

1. **Predict.** `Predict` computes `Weight * x + Bias` with the
   numbers we have now, and returns the output. `Train` passes it
   on to the next step.
2. **Compare.** `error = expected - output`, the first line of
   `AdjustWeights`. Its sign is the useful part: positive means
   the prediction is too low, negative means too high.
3. **Adjust.** Move `neuron.Bias` and `neuron.Weight` a little,
   using the error.

### The adjust rule, and why it works

`neuron.Bias += LearningRate * error;` — raising `b` raises `y`.
So when the prediction is too low (positive error) `b` must go up, and
when it is too high, down. The sign of the error already says which,
so no `if` is needed. The step is proportional to the error: a
big error gives a big step, a small error a small one. Near the
answer the steps shrink by themselves, and the number settles.

`neuron.Weight += LearningRate * error * x;` — `k` is multiplied
by `x`, so changing `k` changes the prediction `x` times as much. At
`x = 0` it has no effect at all: that point says nothing about
`k`, and its nudge is zero. A negative `x` turns the direction around, again
with no `if`: there, raising `k` lowers `y`.

`Optimizer.LearningRate` is the *learning rate*, set to `0.01`
in `Main` before training: how much of the error we correct in
one step.
Too large and the numbers jump over the answer; too small and training
takes long — and, less expected, ends further from the answer
(measured at the end of this chapter).

**Try it.** The plot in
[chapter 10](#10-from-a-table-to-a-function) let you set `k` and
`b` by hand. Here the neuron finds them. Drag the two points
anywhere, press Train and watch the loop above swing the line
until it passes through both. The points start at (0, 3) and
(1, 5), the two this chapter trains on. Three sliders set the
number of epochs, the learning rate and the tolerance — the loss
below which training stops early, as in chapter 11. Change one
and train again to see what it does to the result.

<!-- widget: neuron -->
*Interactive figure — drag two points, press Train and watch one neuron find the line through them: [open it on the live page](https://ai.isayenko.net/llm/neural-network/#widget-neuron).*

The figure runs the same three lines, and its learning rate
starts at the same 0.01. On this plane that rate is close to the
limit. One step at
a point changes the prediction at that same point by
`LearningRate * error * (1 + x * x)`: the 1 comes from the bias,
the `x * x` from the weight. At `x = 13`, the edge of the plane,
that is 1.7 times the error. The prediction jumps over the
target and lands 0.7 of the error on the other side: still
closer, so it settles. Above 2 times the error every step would
land further away than it started, and the numbers would blow
up. That is why points far from the Y axis make the line swing
back and forth before it settles, and why a wider plane would
need a smaller learning rate. To see it happen, put a point at
`x = 10` and set the learning rate to 0.1: one step there is 10
times the error, and the figure soon stops and says the loss
grew. The sliders for the epochs, the learning rate and the
tolerance all move by a factor of ten per step.

### Two ways to adjust: by loss, by error

We now have two rules for changing `k` and `b`, and they look
unrelated.

| | By loss, by trial (chapter 11) | By error, by direction (chapter 12) |
|---|---|---|
| What it looks at | the loss: one number for all points | the error of one point, `expected - output`, with its sign |
| The step | nudge `k` and `b` at random; keep the nudge only if the loss fell | `Bias += LearningRate * error`, `Weight += LearningRate * error * x` |
| What it needs | no formula, only a way to measure the loss | the reasoning of the section above: which way each number moves the output |
| The cost | most tries are wasted and undone | none are: every step goes the right way |

They are closer than they look. Both lower the same loss. The
second rule is the answer to "which way does the squared error
fall fastest?" — the slope of the loss, its *gradient*; the
arithmetic is under "Error or loss?" in the next section. So the
error rule is the loss rule with the direction computed instead
of guessed.

Real networks all use the second idea, gradient descent. What
varies is the loss being descended (squared error here,
cross-entropy for predicting the next token) and how the
optimizer refines the step (momentum, Adam).

### Who adjusts the weights?

A fair question about the first `Neuron` class, which had its
own `AdjustWeights` method: does the neuron adjust its own
weights, or does it only keep them?

In the standard design it only keeps them and computes the
output. Adjusting is someone else's job. Training is split into
four roles:

| Role | Standard name | In our program |
|------|---------------|----------------|
| holds the weights, computes the output | *model* (neuron, layer) | `Neuron`: `Weight`, `Bias`, `Predict` |
| measures how wrong the output is | *loss function* | only the error, `expected - output`, computed inside `Optimizer.AdjustWeights`; the loss is never computed |
| works out which way to nudge each weight | *autograd* (backpropagation) | the "times `x`" reasoning above, done by hand, also inside `AdjustWeights` |
| applies the nudge | *optimizer* | `Optimizer.AdjustWeights`, with `Optimizer.LearningRate` |

**Error or loss?** Not the same thing. The *error* is
`expected - output` for one point, and it has a sign: positive
means the prediction is too low, negative too high. The *loss* is
one number that says how wrong the model is overall, and it is
never negative: here the error squared, and over all points the
average of the squares — the mean squared error of chapter 11.
Our program never computes the loss, yet it lowers it. The two
update lines are what you get by asking "which way does the
squared error go down?": its slope with respect to `b` is
`-2 * error`, and with respect to `k` it is `-2 * error * x`. We
step against the slope, and the 2 is absorbed into the learning
rate. That is exactly the calculation autograd will do for us in
[task-0004](../tasks/task-0004.md).

Two things follow from the split:

- **The learning rate belongs to the optimizer**, not to the
  neuron. It says how big a step to take, and taking the step is
  the optimizer's work.
- **The neuron should not need the expected answer.** To compute
  an output it needs only `x`. The first `Predict` was handed
  `expected` too, only so that `AdjustWeights` could use it
  later.

A neuron that adjusts itself is fine when there is only one. The
split pays off with thousands of them: one optimizer updates
them all with the same rule, and no neuron has to carry its own
copy of it.

The program then made the split in code. `Neuron` now holds only
`Weight` and `Bias` and has `Predict(x)`. A separate `Optimizer`
class has `LearningRate` and `AdjustWeights`, and the loop passes
the output from one to the other.

**Are the error, the loss function and autograd part of the
optimizer?** No. In the standard design they are four separate
pieces, and each passes its result to the next:

| Piece | Gets | Gives |
|-------|------|-------|
| model | input | output |
| loss function | output, expected | loss |
| autograd | loss | a gradient for each weight |
| optimizer | gradients, learning rate | updated weights |

Our `Optimizer.AdjustWeights` does the last three jobs in its
three lines: the error, the "times `x`", and the update. That is
fine for one neuron. A strict optimizer receives the gradients
ready-made and only applies them. The autograd piece is built in
[task-0004](../tasks/task-0004.md), and the MLP of
[task-0005](../tasks/task-0005.md) uses the full split.

### Mistakes worth making

Three things went wrong on the way. Each one is a lesson.

- **Whole numbers cannot take small steps.** With `int`, a step
  of `learning_rate * error` rounds to nothing. The parameters
  must be `double`. (Real networks use `float`, 32 bits instead
  of 64, to save memory.)
- **Multiplying does not work.** `k *= 1.1` never leaves zero and
  never changes sign, and a fixed 10% step never settles — it
  keeps jumping around the answer. Adding a step proportional to
  the error fixes all three.
- **The points must take turns.** Training on point 1 for 1,000
  iterations and then on point 2 for 1,000 ends at about `k = 1`,
  `b = 4`. That fits (1, 5) and misses (0, 3): the second point
  undid the first. So both points go inside each iteration. One
  full pass over all the training data is an *epoch*.

### The result

With 1,000 epochs (`epochsCount`) and learning rate 0.01:

```text
Epoch max: 1000
Learning rate: 0.01
Weight: 1.9976635143676509, Bias: 3.001454560911526
```

The last line comes from `Neuron.ToString()`: `Weight` is k and
`Bias` is b.

Not 2 and 3, but off by less than 0.002 at both points. More or
less close — the same standard as in chapter 11. Other epoch
counts are in the table below.

### How many epochs are enough?

The same program, run with different epoch counts (learning rate
0.01, 2 points):

| Epochs                   | k                  | b                 |
| ------------------------ | ------------------ | ----------------- |
| 1                        | 0.0497             | 0.0797            |
| 10                       | 0.442969           | 0.709493          |
| 100                      | 1.790862           | 2.827530          |
| 1,000                    | 1.997664           | 3.001455          |
| 10,000                   | 1.9999999999999667 | 3.000000000000022 |
| 100,000                  | 1.9999999999999667 | 3.000000000000022 |
| 1,000,000 to 100,000,000 | 1.9999999999999667 | 3.000000000000022 |

(The first four rows are shortened to 6 decimals; the rest show
every digit the program prints. The current program prints k as
`Weight` and b as `Bias`.)

**Convergence.** The moment the numbers stop changing in any way
that matters: training has settled on its answer. "The model
converged" means the loss stopped going down. In the table `k`
and `b` move a lot between 100 and 1,000 epochs, a little
between 1,000 and 10,000, and not at all after — the run
converged by about 10,000 epochs. Chapter 11 used the same word
with a tolerance: there "settled" meant "the loss got below a
chosen number"; here nothing is chosen, the numbers just stop.

There are three phases.

1. **Learning.** From 1 to 1,000 epochs, every tenfold increase
   gets much closer to 2 and 3.
2. **Converged.** By 10,000 epochs the numbers are right to 13
   decimal places.
3. **Nothing changes.** After that not even the last digit moves.
   The error is now so small that `LearningRate * error` is
   below what a `double` can add to `b`, so the update rounds to
   nothing. The flat part of the curve is called a *plateau*.

So exactly 2 and 3 is out of reach for this rule in `double` —
but only by about 0.00000000000003.

The lesson is shared with real training: past convergence, extra
epochs only burn time. 100,000,000 epochs give the same numbers
as 10,000. Real training watches the loss and stops when it no
longer improves; this is called *early stopping*.

The learning rate decides how many epochs are needed, and also
where the numbers stop. That has a surprise in it — the next
section.

### A smaller learning rate is not more precise

The run above stops 0.00000000000003 short of 2 and 3. A natural
idea: take smaller, more careful steps and get closer. So
`learning_rate` was changed by hand in the file from 0.01 to
0.0001, with 100,000,000 epochs (an earlier version of the
program, which printed only `k` and `b`):

```text
k: 1.9999999999966689, b: 3.0000000000022204
```

Worse — a hundred times further away. Then the other way, the
rate set by hand to 0.1, again 100,000,000 epochs:

```text
k: 1.9999999999999971, b: 3.0000000000000018
```

Ten times closer than with 0.01. Measured for a row of rates,
each set by hand and run until an epoch changes nothing:

| Rate    | Epochs to settle | Final k            | Final b            | Error in b | 2.2e-16 / rate |
| ------- | ---------------- | ------------------ | ------------------ | ---------- | -------------- |
| 0.00001 | 5,741,668        | 1.9999999999666929 | 3.0000000000222045 | 2.2e-11    | 2.2e-11        |
| 0.0001  | 634,418          | 1.9999999999966689 | 3.0000000000022204 | 2.2e-12    | 2.2e-12        |
| 0.001   | 69,438           | 1.999999999999667  | 3.000000000000222  | 2.2e-13    | 2.2e-13        |
| 0.01    | 7,510            | 1.9999999999999667 | 3.000000000000022  | 2.2e-14    | 2.2e-14        |
| 0.1     | 772              | 1.9999999999999971 | 3.0000000000000018 | 1.8e-15    | 2.2e-15        |
| 0.5     | 120              | 1.9999999999999996 | 3                  | 0          | 4.4e-16        |
| 1       | 2                | 2                  | 3                  | 0          | 2.2e-16        |

(`2.2e-11` means 2.2 divided by 10 eleven times:
0.000000000022. The current program prints k as `Weight` and b
as `Bias`.)

**Why.** Training stops when the update `rate * error` is too
small to change `b`. A `double` near 3 cannot hold every number:
its neighbours are about 4.4e-16 apart, so an update under half
of that, 2.2e-16, rounds away. With a smaller rate the update
falls under this limit while the error itself is still large.
Rule of thumb: the final error is about `2.2e-16 / rate` — the
last column, next to the measured one. A ten times smaller rate
means a ten times larger final error and about ten times more
epochs. And 100,000,000 epochs were far too many both times:
rate 0.0001 settles after 634,418 epochs, rate 0.1 after 772.

**The other direction.** Larger rates settle faster and closer.
Rate 1 corrects the whole error in one step, and on this data it
lands on exactly 2 and 3 after two epochs. Above 1 every step
jumps over the answer. Up to 1.5 the jumps still shrink (rate
1.25 settles after 74 epochs). At 1.5 they stop shrinking: `k`
and `b` circle the answer forever. Above 1.5 they grow — this is
*divergence*, the opposite of convergence:

| Rate | After 10 epochs  | After 100 epochs      | End                     |
| ---- | ---------------- | --------------------- | ----------------------- |
| 1.5  | k 4.06, b 2.14   | k 0.05, b -0.06       | never settles           |
| 1.6  | k 11.8, b 3.68   | k 2,630,682, b 207,015 | not a number, epoch 5,103 |
| 2    | k 488, b 732     | k -1.4e24, b -2.2e24  | infinity, epoch 1,290   |

**These numbers belong to this tiny data set.** Two points, two
parameters, a line that fits exactly — here rate 1 is the best.
In real training rates near 1 diverge at once; usable rates are
far smaller, and the right one is found by trying. The learning
rate is a *hyperparameter*: a setting chosen by a person, not
learned by training. What carries over is the shape: too small
is slow and stops early, too large runs away, and smaller is not
the same as more precise.

**Does the rate have to stay the same?** No. One fixed rate is a
convention, not a requirement, in two senses.

1. **The same for `k` and `b`.** A separate rate for each would
   still work here. The standard is one rate for all parameters,
   because with millions of them nobody could tune each by hand.
   Real training often uses an optimizer such as Adam, which
   adapts the step size for every parameter automatically.
2. **The same during the whole run.** Not required either. A
   *learning rate schedule* starts with a large rate to move
   fast and shrinks it later. On our data that gains nothing:
   the table shows a large rate settling both faster and closer.
   Schedules matter in real training, where a large rate makes
   the loss bounce and a smaller one lets it settle.

For our program one fixed rate for both is the standard choice.

**The names.** The two update lines are *gradient descent*. For a
single neuron like ours the rule also has an older name, the
*delta rule*. The *gradient* is the slope of the loss for each
parameter: `-2 * error` for `b` and `-2 * error * x` for `k`, as
shown in "Error or loss?". Gradient descent steps *against* it.
That is why the program adds `error` and `error * x`: the
downhill direction, with the 2 folded into the learning rate.
Our loop updates after every single point; that
variant is called *stochastic* gradient descent.

**Against chapter 11.** On the line, hill climbing needed 256
tries and threw away more than half of them (108 kept, 42.2%); on
the sine it kept 1 in 44. Here there were 2,000 updates — 1,000
epochs of 2 points — and every one moved the right way. An honest
note: 2,000 is more than 256. With two parameters guessing is
cheap, and our learning rate is cautious. The gain is that
nothing is wasted, however many parameters there are — and that
is exactly where the random nudges failed.

**Real LLMs.** The same three steps — predict, compare, adjust —
with a learning rate and many epochs, or less than one: the
largest models see most of their text only once.

**What is still missing.** We found the directions by reasoning:
"raising `b` raises `y`". With thousands of parameters and bends
between them nobody can reason it out by hand. Computing the
gradient automatically, for any formula, is *autograd*
([task-0004](../tasks/task-0004.md)).

### From one neuron to many

Is the next step a few more neurons, and then the next layer?
Yes, in that order, with one step before both.

1. **Add the bend.** Give the neuron ReLU. Without it any number
   of linear neurons added together is still one straight line.
   This is
   [chapter 13](#13-the-activation-function-one-neuron-draws-a-hinge).
2. **Several neurons side by side**, plus one output neuron that
   sums them: one *hidden layer*. This is exactly the
   [one formula](#one-formula-for-the-whole-chain) of chapter 10,
   and it can fit the sine chain. This is
   [chapter 14](#14-a-layer-many-hinges-make-a-polygonal-line).
3. **Another layer** after the first one.

```mermaid
flowchart LR
    x(["x (input)"]) --> h1["neuron 1"] & h2["neuron 2"] & h3["neuron 3"]
    h1 & h2 & h3 --> o["output neuron: sum"]
    o --> y(["y (output)"])
```

Each neuron adds one bend. So `N` neurons give up to `N` bends
and up to `N + 1` straight pieces. That count holds for one input
and one hidden layer: with more layers the number of pieces grows
much faster than the number of neurons, and with many inputs the
pieces are flat patches, not lines.

What changes at step 2 is the adjust rule. The output neuron
keeps a rule like ours. A hidden neuron does not see the error
directly: "which way to step" has to be passed back to it through
the output neuron. This is *backpropagation* — working out each
weight's share of the error by going backwards from the output,
layer by layer.

For a few neurons it can be done by hand; beyond that it is
tiresome and easy to get wrong. That is exactly why a later step
automates it ([task-0004](../tasks/task-0004.md)). The whole road
from here is in ["What comes next"](#what-comes-next).

## 13. The activation function: one neuron draws a hinge

**Idea.** The neuron of chapter 12 computes a sum, `k*x + b`, and
returns it as it is. Now the sum goes through one more step
before it leaves the neuron: a fixed rule that bends it. The
simplest such rule is "negative becomes zero". With it the neuron
no longer draws a straight line. It draws a *hinge*: flat at
zero on one side of a point, a straight slope on the other.

**Why.** A straight line is all a neuron without a bend can do,
and — shown below in two lines of algebra — all that any number
of them can do together. The bend is what lets many neurons add
up to a curve. This is step 1 of
["From one neuron to many"](#from-one-neuron-to-many).

**In plain words.** The standard terms:

- *Activation function* — the fixed rule applied to the sum
  before it becomes the neuron's output. Short: the *activation*.
- *Linear* — drawing a straight line. A neuron without an
  activation is linear.
- *Non-linear* — anything that is not one straight line. The
  bend makes the neuron non-linear, and that is its whole job.
- *ReLU* (rectified linear unit) — the activation "negative
  becomes zero": `max(0, s)`.
- *Hinge* — the picture of one neuron with ReLU: two straight
  pieces that meet at a point, one of them flat. Not a standard
  term for the neuron; it is the plain name for the shape.
- *Pre-activation* — the sum before the bend, `w*x + b`. The
  output after the bend is the *activation* of the neuron (the
  same word again, for the value this time).

**A change of letter.** From here on the weight is written `w`,
as most texts do: `y = w*x + b`. It is the same number as the `k`
of chapters 10 to 12; `b` stays `b`.

**Here.** Only the interactive figure below. The neuron with
ReLU is not written in C# yet: its `llm/neural/` counterpart,
next to [`hello-neuron.cs`](../../llm/neural/hello-neuron.cs), is
still to come ([task-0018](../tasks/task-0018.md)). The bend
itself already appears once in the code, in
[`ChainModel.cs`](../../llm/LearningLlm/ChainModel.cs) of chapter
11, as `Math.Max(0, x - _knots[i])`.

### Why a straight line is not enough

One neuron without a bend is `y = w*x + b`: a straight line.
More of them do not help, whichever way they are connected.

**One after another.** The first neuron computes
`h = w1*x + b1`. The second takes `h` as its input:

```text
y = w2*h + b2
  = w2*(w1*x + b1) + b2
  = (w2*w1)*x + (w2*b1 + b2)
```

That is again "a number times `x`, plus a number": one straight
line, with slope `w2*w1`. With real numbers: `h = 2x + 1`
followed by `y = 3h - 4` is `y = 6x - 1`. Two neurons, four
parameters — and nothing a single neuron with `w = 6`, `b = -1`
could not do.

**Side by side.** Two neurons get the same `x` and their outputs
are added:

```text
y = (w1*x + b1) + (w2*x + b2)
  = (w1 + w2)*x + (b1 + b2)
```

One straight line again. A hundred linear neurons, in any number
of layers, collapse into one `y = w*x + b` the same way. The sine
wave of chapter 10 stays out of reach.

So something between the neurons must *not* be a straight line.
That something is the activation function.

### ReLU: negative becomes zero

The fix is small. The neuron computes its sum as before and then
passes it through a fixed rule `f`:

```text
s = w*x + b        the sum, as in chapter 12
y = f(s)           the bend
```

The simplest useful `f` is ReLU: if the sum is negative, return
0; otherwise return the sum unchanged. In one line:

```text
y = max(0, w*x + b)
```

Take `w = 1`, `b = -2`, so the sum is `x - 2`:

| `x` | sum `x - 2` | output `max(0, sum)` |
|----:|------------:|---------------------:|
| -1  | -3          | 0                    |
| 0   | -2          | 0                    |
| 2   | 0           | 0                    |
| 3   | 1           | 1                    |
| 5   | 3           | 3                    |

Left of `x = 2` the output is 0, whatever `x` is. Right of it the
output climbs with the sum. On the plane that is a hinge: a flat
piece lying on the X axis, a bend at `x = 2`, then a straight
slope.

```mermaid
flowchart LR
    x(["x (input)"]) -- "weight w" --> n(("Σ<br/>w·x + b")) --> f["ReLU<br/>max(0, ...)"] --> y(["y (output)"])
```

The sum and the bend are usually drawn as one circle; they are
split here to show the order: first the sum, then the bend.

**Try it.** Set `w` and `b` with the sliders. The solid line is
the neuron's output. The dashed line is the sum before ReLU — the
plain line of [chapter 10](#10-from-a-table-to-a-function) — so
you can see what ReLU cut away: everything under the X axis. The
dot marks the bend. Uncheck "activation: ReLU" to get the plain
line back and compare.

<!-- widget: hinge -->
*Interactive figure — set `w` and `b` with two sliders, turn ReLU on and off, and watch one neuron draw a hinge: [open it on the live page](https://ai.isayenko.net/llm/neural-network/#widget-hinge).*

### What w and b mean now

In chapter 10, `k` was the slope and `b` was where the line
crosses the Y axis. Both are still true for the dashed line. For
the hinge they read a little differently.

- **`w` sets the slope of the sloped side** — and its sign
  decides which side is flat. With `w` above zero the sum is
  negative on the left, so the hinge is flat on the left and
  climbs to the right. With `w` below zero it is the other way
  around: the hinge comes down from the left and is flat on the
  right.
- **The bend sits where the sum is zero.** Solve
  `w*x + b = 0` for `x`:

  ```text
  x = -b / w
  ```

  With `w = 1`, `b = -2` the bend is at `x = 2`. With `w = 2`,
  `b = -6` it is at `x = 3`.
- **`b` moves the bend.** It still slides the dashed line up and
  down, as in chapter 10; the point where that line crosses the
  X axis slides with it, and the bend is that point. With `w`
  above zero, raising `b` moves the bend to the left.

Three things to get exactly right:

- **The output is never negative.** A hinge can only go up from
  zero. Going down is the job of whoever uses the output, by
  multiplying it by a negative number — the next chapter.
- **With `w = 0` there is no bend.** The sum is `b` for every
  `x`, so the output is the flat line `max(0, b)`, and
  `-b / w` would divide by zero. In the figure, set `w` to 0 to
  see it.
- **The bend can be anywhere, also far away.** With a small `w`
  and a large `b` it leaves the plane, and what stays in view is
  one straight piece: only the slope, or only zero.

The bent line of chapter 10, `max(0, x - a)`, is this neuron
with `w = 1` and `b = -a`: its bend is at `x = -b/w = a`. There
the bend position was written by hand. Here it follows from two
numbers that training can search for.

### The activation is fixed, not trained

ReLU has no numbers inside. `max(0, s)` is the same rule for
every neuron, before training and after it. So adding it adds no
parameters: the neuron still has exactly two, `w` and `b`, and
training still searches only for those.

The roles are worth keeping apart:

| | Who sets it | Changes during training? |
|---|---|---|
| `w` and `b` | training | yes — they are the parameters |
| which activation to use | a person, when designing the network | no — it is part of the architecture |
| the learning rate, the number of epochs | a person | no — they are hyperparameters |

A neuron with ReLU and the weights `w = 1`, `b = -2` is fully
described by "ReLU, 1, -2": the first word is the shape of the
formula, the two numbers are what was learned. This is the same
split as architecture and weights in
[chapter 11](#what-we-have-just-built-is-a-neural-network).

### Other activation functions

ReLU is one of several. All do the same job — they make the
neuron's output something other than a straight line — with
different shapes. Here `s` is the sum `w*x + b`.

| Name | Rule | Shape | Where it is met |
|------|------|-------|-----------------|
| step | 1 if `s` is above zero, else 0 | a jump from 0 to 1 | the perceptron ([chapter 12](#is-a-neuron-a-perceptron)) |
| sigmoid | `1 / (1 + e^(-s))` | a smooth S from 0 to 1 | older networks; outputs that mean "how likely" |
| tanh | `tanh(s)` | a smooth S from -1 to 1 | older networks |
| ReLU | `max(0, s)` | a hinge | the usual default |

Why ReLU became the default:

- **It is cheap.** One comparison, no `e` to a power.
- **Its slope is easy.** On the sloped side the output changes
  exactly as much as the sum does, so training gets a clear
  signal which way to step. Sigmoid and tanh flatten at both
  ends; far from zero a change of the sum barely changes the
  output, and the steps of training shrink towards nothing.
- **The step has no slope at all.** It is flat everywhere except
  at the jump, so "which way does the output move if I nudge
  `w`?" has no answer. That is why the perceptron needed its own
  learning rule, and why the step is not used with gradient
  descent.

For drawing a path there is one more reason to like it: a sum of
hinges is a chain of straight segments, the picture this journal
has used since chapter 10.

### What changes for training

Chapter 12's adjust rule moved `w` and `b` after every point.
With ReLU that stays true on the sloped side of the hinge only.

On the sloped side the output *is* the sum, so the reasoning of
chapter 12 holds unchanged: raising `b` raises `y`, and `w`
counts `x` times as much. On the flat side the output is 0, and
a small change of `w` or `b` leaves it at 0. For a point there,
"which way should I move the numbers?" has no answer, so the
honest step is no step at all. The neuron learns only from the
points that land on its sloped side.

This has a known failure. If every training point lands on the
flat side, nothing ever changes: the output is 0 everywhere, and
no step can move the bend back. Such a neuron is called *dead*
(the *dying ReLU* problem). With one neuron that is fatal; with
many it is usually a few lost neurons out of thousands.

The exact rule — the step is multiplied by the slope of the
activation, 1 on the sloped side and 0 on the flat one — belongs
to backpropagation, and gets its own chapter after the next one.
That is also why this chapter's figure has no Train button.

### From one hinge to a polygonal line

One hinge is one bend. That is still far from a sine wave — but
now adding neurons is no longer pointless. Add two hinges with
bends at different `x`, and the sum bends twice: it is made of
three straight pieces. Add `N` of them and you get up to `N`
bends and `N + 1` pieces — a polygonal chain.

This is exactly the formula of
["One formula for the whole chain"](#one-formula-for-the-whole-chain)
in chapter 10, which
[chapter 11](#the-same-loop-on-the-sine-wave) fitted to the sine
wave:

`y = b + c1*max(0, x - a1) + c2*max(0, x - a2) + ...`

Each `max(0, x - a)` is one hinge of this chapter. The
multipliers `c` belong to one more neuron, the *output neuron*,
which adds the hinges up; a negative `c` turns a hinge downwards,
and that is how the chain comes down again. In chapter 11 the
bend positions were fixed by hand and only the `c` were found.
With real neurons every hinge has its own `w` and `b`, so
training moves the bends too.

That is
[the next chapter](#14-a-layer-many-hinges-make-a-polygonal-line):
several hinges, one output neuron that sums them, and a polygonal
line that fits a path you draw.

**Real LLMs.** Every one of them has an activation function
after the sums, in each of its layers; without it the whole
model would collapse into one straight-line formula, exactly as
in the algebra above. Modern models mostly use smooth relatives
of ReLU, such as GELU: nearly the same hinge, with the corner
rounded off. The idea is unchanged — a fixed bend with no
parameters, applied to every sum.

## 14. A layer: many hinges make a polygonal line

**Idea.** One neuron with ReLU draws one hinge. Put several such
neurons side by side, give all of them the same `x`, and let one
more neuron add their hinges up. The sum is a line made of
straight pieces that bends once for every neuron: a *polygonal
line*. With enough neurons it can follow any path you draw.

**Why.** This is step 2 of
["From one neuron to many"](#from-one-neuron-to-many), and the
first thing in this journal that deserves the name *network*:
neurons whose outputs feed another neuron. It is also the chain
of segments of chapters 10 and 11 again — this time built from
neurons, with nothing fixed by hand.

**In plain words.** The standard terms:

- *Layer* — a row of neurons that all get the same inputs and
  work side by side. None of them sees the others.
- *Hidden layer* — a layer in the middle: its outputs go to other
  neurons, not to the reader. "Hidden" means only that; nothing
  is secret about it.
- *Output neuron* — the neuron at the end. Its inputs are the
  outputs of the hidden layer; its output is the answer `y`.
- *Width* — the number of neurons in a layer.
- *Polygonal line* — a line made of straight pieces joined end to
  end. Chapter 10 called the same thing a polygonal chain.

**Here.** Only the interactive figure below; its model and its
training loop are at the top of
[`layer.js`](../../site/widgets/layer.js), written to be read. The
C# counterpart in `llm/neural/` is still to come
([task-0019](../tasks/task-0019.md)).

### From one hinge to many

Take `N` neurons of chapter 13. Each has its own weight and bias,
so each draws its own hinge from the same `x`:

```text
h1 = max(0, w1*x + b1)
h2 = max(0, w2*x + b2)
...
hN = max(0, wN*x + bN)
```

One more neuron takes these `N` numbers as its inputs. It is a
plain neuron of chapter 12 with many inputs: it multiplies each
input by its own weight, adds them up, and adds a bias. It has no
bend of its own.

```text
y = c0 + c1*h1 + c2*h2 + ... + cN*hN
```

Written in one line:

```text
y = c0 + c1*max(0, w1*x + b1) + ... + cN*max(0, wN*x + bN)
```

The parts and their names:

| Part | What it is | Name |
|------|------------|------|
| `max(0, wi*x + bi)` | one hinge | a *hidden neuron* |
| all `N` of them together | the row of hinges | the *hidden layer* |
| `wi`, `bi` | where hinge `i` bends, and how steeply it climbs | weight and bias of hidden neuron `i` |
| `c1` … `cN` | how much of each hinge goes into the answer | the weights of the *output neuron* |
| `c0` | lifts or lowers the whole line | the bias of the output neuron |

The letters `c` are the multipliers of
["One formula for the whole chain"](#one-formula-for-the-whole-chain)
in chapter 10. That formula is this one with every `w` set to 1.

**What each number does to the picture.** Go along `x` from left
to right. Each time `x` passes a bend, one hinge switches on or
off, and the slope of the sum changes by `ci*wi`. Between two
bends nothing switches, so the sum is one straight piece. A
negative `c` turns its hinge downwards — that is how the line
comes down again, although no hinge can go below zero by itself.

**A worked example.** Three hidden neurons, all with `w = 1`, and
bends at `x` = -4, 0 and 4:

```text
y = 1*max(0, x + 4) - 2*max(0, x) + 1*max(0, x - 4)
```

| `x` | `max(0, x + 4)` | `max(0, x)` | `max(0, x - 4)` | `y` |
|----:|----------------:|------------:|----------------:|----:|
| -6  | 0               | 0           | 0               | 0   |
| -2  | 2               | 0           | 0               | 2   |
| 0   | 4               | 0           | 0               | 4   |
| 2   | 6               | 2           | 0               | 2   |
| 4   | 8               | 4           | 0               | 0   |
| 6   | 10              | 6           | 2               | 0   |

Flat at 0, up to 4, down to 0, flat again: a tent. The slope is
0, then 1, then 1 - 2 = -1, then -1 + 1 = 0. Three neurons, three
bends, four straight pieces.

**Counting the parameters.** Every hidden neuron has 2 numbers,
`w` and `b`. The output neuron has one weight for each hidden
neuron, plus its bias. Together:

```text
2N + N + 1 = 3N + 1
```

For the tent, `N = 3`: 6 + 3 + 1 = 10 numbers. For 6 neurons it
is 19; for 50 neurons, 151; for 200, 601. The activation adds none
([chapter 13](#the-activation-is-fixed-not-trained)).

### The standard picture

```mermaid
flowchart LR
    x(["x (input)"]) -- "w1" --> h1(("h1"))
    x -- "w2" --> h2(("h2"))
    x -- "w3" --> h3(("h3"))
    h1 -- "c1" --> o(("Σ"))
    h2 -- "c2" --> o
    h3 -- "c3" --> o
    o --> y(["y (output)"])
```

This is how a network is usually drawn: `x` on the left, a
column of circles for the hidden layer, one circle for the output
neuron, `y` on the right. Every arrow carries one weight. The
biases are not drawn; each circle has one inside. A circle of the
hidden layer stands for the sum and the bend together, as chapter
13 said.

Read it left to right and you get the formula: `x` goes to every
hidden neuron, each returns its hinge, the output neuron adds
them up. Computing `y` from `x` this way is called the *forward
pass*.

In the usual way of counting, this network has *one hidden
layer* and is *3 neurons wide*. The input is not counted as a
layer: it computes nothing.

### More neurons, more bends, a closer fit

One neuron gives one bend. `N` neurons give up to `N` bends and
up to `N + 1` straight pieces. A path with many turns needs many
pieces, so it needs many neurons; a smooth curve is followed
better the shorter the pieces are.

That is the whole of a famous result, in plain words: with enough
hidden neurons, one hidden layer can come as close as you like to
any continuous path. Its name is the *universal approximation
theorem*. It says that the right numbers exist. It does not say
how many neurons are needed, and it does not say that training
will find the numbers.

**The same shape as chapter 11.** The
[chain fitted to the sine wave](#the-same-loop-on-the-sine-wave)
was exactly this formula, with two things done by hand: the knots
were placed every 45 degrees, and every `w` was 1. Only `b` and
the 8 multipliers were searched for — 9 numbers. Here every bend
has its own `w` and `b`, and training moves them. Nobody says
where the knots go.

### Try it: draw a path

Draw any path on the plane, choose how many neurons the hidden
layer has, and press Train. The solid line is the layer's output.
Export saves the drawn path as a small text file, `path.tsv` —
one row per drawn `x`: `x`, a tab, `y` — and Import loads such a
file back, so a path can be kept or sent to someone.

**The formula above the plane is the solid line.** It is the
formula of ["From one hinge to many"](#from-one-hinge-to-many)
written out for the chosen number of neurons, and it is the whole
polygonal line on the plane:

- `max(0, wi*x + bi)` is one hidden neuron's hinge. It bends at
  `x = -bi/wi`.
- `ci` is the output neuron's weight for that hinge: how much of
  it to add, and whether it bends the line up or down.
- `c0` is the output neuron's bias. It shifts the whole line up
  or down.

Give it any `x`, add up the scaled hinges plus `c0`, and you get
the `y` the figure draws. Training searches for the `3N + 1`
numbers in it: 19 for the 6 neurons the figure starts with, 3,001
for the 1,000 it goes up to. The neurons slider moves one by one
up to 20, where one more neuron changes most, then in larger
steps: 25 to 50 by fives, 60 to 100 by tens, then 125, 150, 175,
200, 250, 300, 400, 500, 750, 1,000.

Under the sliders the figure counts the layer's numbers and bends
against the points of the path. A polygonal line with `N` bends
can pass through `N + 2` points exactly. So from that many
neurons on — 103 for a path drawn across the whole plane, which
has 105 points — the line turns into a warning: the layer can
pass through every point. That is memorising the points, not
learning their shape.

**A neuron, and a network, as functions.** A hidden neuron is the
function `h = max(0, w*x + b)`; the plain `w*x + b` is the neuron
of chapter 12, written there as `k*x + b`, before the bend was
added. The sum in the formula is also a neuron. The output neuron
takes the `N` hinges as its inputs, with the weights `c1` … `cN`
and the bias `c0`: the same "weights times inputs, plus bias",
only with `N` inputs instead of one — and without a bend here. So
a network is not a special "sum" operation. It is neurons feeding
a neuron: functions inside a function. With one hidden layer that
happens to read as a sum. With more layers the nesting goes
deeper: `neuron(neurons(neurons(x)))`.

Tick "show each neuron's part of the sum" to see the pieces the
line is added up from. Each thin coloured line is one neuron's
part, `ci*max(0, wi*x + bi)` — its hinge already multiplied by
its output weight — and a dot marks where it bends. At any `x`,
the thin lines added together, plus `c0`, give the solid line.

Under the figure is a table of all the numbers, one row per
hidden neuron: `w`, `b`, the bend `x = -b/w`, and `c`, with
`c0` above it. The table changes as training runs. Point at a row
to see that neuron's part on the plane. Above 100 neurons the
table shows the first 100 rows until "show all rows" is ticked,
and the parts view draws at most 100 of the thin lines, evenly
picked.

**The table is the trained model of your path.** When training
stops, the table and `c0` hold `3N + 1` numbers — 19 for 6
neurons, 601 for 200, 3,001 for 1,000. Put them into the formula above the plane
and you get the solid line back. The line on the plane is only a
drawing of them.

**Numbers plus formula.** The table alone means nothing. It is a
model only for someone who knows that the numbers go into
`y = c0 + c1*max(0, w1*x + b1) + … + cN*max(0, wN*x + bN)`. The
formula — its shape and the number of neurons — is the
*architecture*. The table is the *weights*. Together they are
the model: the same split as in
["What exactly is 'the model'?"](n-gram-language-model.md#what-exactly-is-the-model)
in Part 1.

**It is an approximation of the path, not the path.** The drawn
path is a list of points. The model is a function: it gives a
`y` for any `x`, also for an `x` that was never drawn. And it
matches the drawing only as closely as the loss says.

**Real LLMs.** A downloaded LLM is literally this: a file of
weight tables, billions of numbers instead of 601. The file is
useless without the code that knows the formula to put them
into.

<!-- widget: layer -->
*Interactive figure — draw a path, choose the number of neurons, press Train and watch a layer of hinges fit a polygonal line to it: [open it on the live page](https://ai.isayenko.net/llm/neural-network/#widget-layer).*

Things to try:

- **One neuron.** One hinge is all it has. It finds the best
  single bend and stops.
- **Three, then eight, then twenty, then fifty**, on the same
  path. The line gets more bends and follows the path more
  closely.
- **Two hundred.** First move the learning rate one step down,
  to 0.00001. At the starting rate so many neurons do not fit
  better but worse — see the last rows of the table below and
  ["How the figure trains"](#how-the-figure-trains).
- **A thousand**, at the same 0.00001. It trains, slowly, and the
  line under the sliders warns that so many bends can pass
  through every point of the path.
- **The Tent preset with 3 neurons.** The path has three corners,
  and three bends are enough for it: the loss goes almost to
  zero. This is the worked example above, found by training.
- **Redraw part of the path while training runs.** The line
  follows the new path; nothing has to be restarted.

On the Wave preset, with the figure's starting settings (10,000
epochs, learning rate 0.0001):

| Neurons | Parameters | Loss | Off by about |
|--------:|-----------:|-----:|-------------:|
| 1       | 4          | 9.71 | 3.1          |
| 3       | 10         | 2.69 | 1.6          |
| 6       | 19         | 0.19 | 0.44         |
| 10      | 31         | 0.16 | 0.40         |
| 20      | 61         | 0.0052 | 0.07       |
| 50      | 151        | 0.0008 | 0.03       |
| 100     | 301        | 0.0009 | 0.03       |
| 150     | 451        | the loss grew, epoch 270 | — |
| 200     | 601        | 7.17   | 2.7        |
| 500     | 1,501      | the loss grew, epoch 1 | — |
| 1,000   | 3,001      | the loss grew, epoch 1 | — |

**What the loss says.** The loss is one number for how far the
layer's outputs are from the drawn path. Here it is the mean
squared error of [chapter 11](#11-the-training-loop-let-the-program-search):
at every drawn point take the difference between the path and
the line, square it, and average the squares. 0 means the line
goes through every point; lower is better. It is a measure of
error, not a percentage and not a score out of anything: its
size depends on the scale of `y`, so 0.19 is small on a plane
that goes from -10 to 10 and would be huge on one that goes from
-0.1 to 0.1. Its square root — the last column — is easier to
read: how far the line is from the path on average. (Chapter 7
introduced
[the loss](n-gram-language-model.md#7-how-good-is-the-model-the-loss)
for a language model; the number is computed differently there,
the idea is the same.)

The table shows the best loss of each run, which is what the
figure keeps — see
["When to stop, and which weights to keep"](#when-to-stop-and-which-weights-to-keep).

### How the figure trains

Everything the figure does is stated here; nothing is hidden.

**The training data.** The path is stored as one `y` for every
quarter of a unit of `x`: at most 105 points across the plane.
Only the places where a path is drawn are points.

**The start.** Every press of Train begins from the same place:

- the bends are spread evenly across the drawn path — every
  hidden neuron gets `w = 1` and the `b` that puts its bend in
  its own spot;
- every output weight `c` is 0, and so is `c0`. The first line is
  flat, `y = 0`.

Nothing is random, so the same path and the same settings always
give the same result. Real networks start from small random
numbers instead; the even spread is a help we give this one,
because a bend that starts outside the path may never find its
way in.

**One epoch** goes through the points in turn. For each point it
does the three steps of chapter 12 — predict, compare, adjust:

```text
error = expected - output

c0 += rate * error                    the output neuron's bias
ci += rate * error * hi               the output neuron's weights

bi += rate * error * ci               hidden neuron i, only if hi > 0
wi += rate * error * ci * x
```

The first two lines of the update are the rule of chapter 12
unchanged. The output neuron is a plain neuron without a bend;
its inputs are the hinges, so `hi` stands where `x` stood.

The last two lines are new. They look like chapter 12's rule with
one more factor, `ci`, and they are skipped where the hinge is
flat — the "no step on the flat side" of
[chapter 13](#what-changes-for-training). Why exactly these two
lines are the right ones is the subject of chapter 15.

Because every `c` starts at 0, the hidden neurons do not move at
all at first: `error * ci` is zero. The output neuron moves
first, and only then do the bends begin to slide.

**The learning rate** starts at 0.0001, far below the 0.01 of
chapter 12. The reason is the one measured there: one step must
not carry the prediction past the target by more than it was off.
Here many numbers move in the same step and each adds its share,
and `x` reaches 13.

So the rate that works depends on the number of neurons, and the
figure does not adjust it for you. The slider moves by a factor
of ten, from 0.000001 to 0.01. On the Wave preset, 10,000 epochs:

| Neurons | 0.00001 | 0.0001 | 0.001 | 0.01 |
|--------:|--------:|-------:|------:|-----:|
| 3       | 1.97    | 2.69   | 7.27  | the loss grew, epoch 2 |
| 6       | 0.36    | 0.19   | 4.18  | the loss grew, epoch 2 |
| 12      | 0.28    | 0.017  | the loss grew, epoch 50 | the loss grew, epoch 1 |
| 50      | 0.021   | 0.0008 | the loss grew, epoch 2  | the loss grew, epoch 1 |
| 100     | 0.0080  | 0.0009 | the loss grew, epoch 1  | the loss grew, epoch 1 |
| 150     | 0.0046  | the loss grew, epoch 270 | the loss grew, epoch 1 | the loss grew, epoch 1 |
| 200     | 0.0034  | 7.17   | the loss grew, epoch 1  | the loss grew, epoch 1 |
| 500     | 0.0033  | the loss grew, epoch 1 | the loss grew, epoch 1 | the loss grew, epoch 1 |
| 1,000   | 0.0049  | the loss grew, epoch 1 | the loss grew, epoch 1 | the loss grew, epoch 1 |

0.0001 stayed finite on every path tried, from 1 to 100 neurons.
0.001 still runs with a few neurons, though it jumps about and
ends worse; from about a dozen neurons it blows up. A rate ten
times smaller than the default was safe at every width tried,
and is about ten times slower.

Above 100 neurons the default rate stops working. With 150 the
loss grows on all three presets (Wave at epoch 270, Tent at
epoch 14, Step at epoch 5,870). With 200 it grows at epoch 2 on
the Tent and the Step; on the Wave it does not blow up, which is
worse to look at: the steps throw most of the bends out of the
path — 12 of 200 stay inside — and the run ends at 7.17, worse
than 3 neurons do. The rate for 200 neurons is 0.00001: the
Wave reaches 0.0034 in 10,000 epochs and 0.00009 in 100,000.
The same 0.00001 holds all the way to 1,000 neurons on all three
presets: with 1,000 the Wave reaches 0.0049 in 10,000 epochs and
0.00013 in 100,000 — no better than 200 do, and five times
slower.
More neurons, smaller step, more epochs — the price of width
when nothing is scaled. Real libraries do not leave this to the reader:
they scale the inputs and the starting numbers so that one rate
suits many sizes. Here nothing is scaled, so that the effect can
be seen.

**The stop.** Five rules can end a run, and the figure says
which one did. They have their own section:
["When to stop, and which weights to keep"](#when-to-stop-and-which-weights-to-keep).

**How long it takes.** The epochs slider goes from 10 to
1,000,000, by a factor of ten. A million epochs take about ten
seconds with 6 neurons, about a minute with 50, about six
minutes with 200 and about a quarter of an hour with 1,000. The page stays usable meanwhile: each frame trains for
at most 12 milliseconds, and the epoch counter shows how far it
has got.

**Why not the loop of chapter 11?** It was tried first: nudge one
of the `3N + 1` numbers at random by up to 0.1, keep the nudge if
the loss fell, otherwise undo it. On the Wave preset, from the
same start, a million tries each:

| Neurons | Nudge and keep, 3 seeds | By direction, 10,000 epochs |
|--------:|-------------------------|----------------------------:|
| 6       | 0.183, 1.217, 0.219     | 0.195                       |
| 12      | 0.173, 0.156, 0.152     | 0.017                       |
| 20      | 0.151, 0.172, 0.033     | 0.005                       |

An honest result: with few neurons guessing does about as well —
when it is lucky with its seed. But it does not get better as the
neurons are added, which is the point of this chapter, and it is
slow: a million tries took 4 to 9 seconds of computing, the
10,000 epochs about a tenth of a second. So the figure steps by
direction.

### When to stop, and which weights to keep

**More epochs can give a worse result.** It is easy to assume
that the loss only falls. It does not. One epoch updates the
numbers once for every point, and each update looks at one point
only: moving the line towards this point can move it away from
another. So the loss *wobbles* — some epochs leave it a little
higher than the one before. Measured on the presets, 100,000
epochs each:

| Path, neurons, rate | Epochs where the loss rose | Best loss, at epoch | Loss at the last epoch |
|---------------------|---------------------------:|--------------------:|-----------------------:|
| Wave, 6, 0.0001     | 10%                        | 0.194, 100,000      | 0.194                  |
| Wave, 12, 0.0001    | 0.3%                       | 0.0125, 100,000     | 0.0125                 |
| Tent, 3, 0.0001     | 47%                        | 0.0000081, 18,458   | 0.0000081              |
| Tent, 8, 0.001      | 8%                         | 0.00058, 6,365      | 0.0014                 |
| Wave, 6, 0.001      | 47%                        | 4.18, 40            | 9.33                   |

With a small step the wobble is tiny and the last epoch is as
good as the best one. With a step near the largest that still
works — the last two rows — the loss can drift up for a long
time: 6 neurons on the Wave at 0.001 were at their best after 40
epochs and never came back to it in 100,000. On paths drawn by
hand the loss rose in up to half of all epochs.

This is not overfitting. Overfitting (chapter 9) is seen on data
the model was not trained on, and this figure has no such data:
it measures the loss on the very points it trains on. What is
seen here is only the search stepping about.

**Keep the best weights.** The remedy is simple. While training
runs, the figure remembers the lowest loss seen so far and a copy
of the numbers that gave it, and replaces both only when a lower
loss comes. The readout shows the loss now, the best loss and the
epoch it came at, and a dashed line on the plane draws the best
numbers whenever the solid line is worse: the solid line wanders,
the dashed one moves only when a better loss is found. When the run ends, the figure puts the best
numbers back: the line, the table and the loss are those of the
best epoch, the two lines become one, and the status line says
which epoch they are from. Untick "keep the best weights of the
run" to see the last epoch as it is, with the dashed best line
beside it. A saved copy of the weights is called a *checkpoint*.

Try it: Tent, 8 neurons, learning rate 0.001, 10,000 epochs. The
last epoch has loss 0.023; the best, from epoch 6,365, has
0.0006.

**Early stopping.** If the loss has stopped improving, the rest
of the epochs are wasted. *Early stopping* ends the run then.
The obvious rule — stop at the first epoch whose loss is higher
than the one before — does not survive the wobble: 3 neurons on
the Wave would stop at epoch 2, with loss 12.4, when 2.7 is
reached by epoch 1,700. The standard remedy is *patience*: stop
only when the best loss has not improved for `P` epochs in a
row. Where each patience stops a run, and the best loss it has
by then (100,000 epochs allowed):

| Path, neurons, rate | P = 1 | P = 10 | P = 100 | P = 1,000 | P = 10,000 | No early stopping |
|---------------------|------:|-------:|--------:|----------:|-----------:|------------------:|
| Wave, 3, 0.0001     | epoch 2: 12.4 | 1,678: 2.71 | 1,768: 2.71 | 2,668: 2.71 | never | 2.39 |
| Wave, 6, 0.0001     | 4,122: 0.195 | 4,131: 0.195 | 4,221: 0.195 | 5,121: 0.195 | 30,916: 0.194 | 0.194 |
| Wave, 12, 0.0001    | 8,715: 0.0176 | 36,289: 0.0132 | 36,379: 0.0132 | 37,279: 0.0132 | never | 0.0125 |
| Step, 3, 0.001      | 203: 0.181 | 212: 0.181 | 658: 0.041 | 2,951: 0.031 | 20,364: 0.028 | 0.027 |
| Tent, 8, 0.001      | 53: 0.456 | 62: 0.456 | 1,158: 0.052 | 2,058: 0.052 | 16,365: 0.00058 | 0.00058 |

A small patience stops far too soon. A large one hardly ever
stops. The figure uses `P = 1,000`: it cannot fire in the first
1,000 epochs, and at the default learning rate it usually ends
close to the best loss the full run reaches. It is still a guess
about the future — the first row gives up at 2.71, and the loss
would have started falling again some 5,000 epochs later; the
last row gives up a hundred times above what 5,000 more epochs
find. Early stopping trades some loss for a lot of time. With
1,000 epochs or fewer on the slider it never fires.

Real training does the same with one difference that matters: it
watches the loss on held-out data
([chapter 9's validation loss](n-gram-language-model.md#train-loss-and-validation-loss)),
not on the training data, so the same rule also stops the run
when overfitting begins.

**Tolerance: stop when it is good enough.** The tolerance of
chapters 11 and 12 is here too, as a slider that moves by a
factor of ten, from 0.0001 to 10, and starts at "off": the run
stops the moment the loss falls below it. A target is handy when
you know what "good enough" is. But how low the loss can go
depends on the path and on the number of neurons. On the Wave
with tolerance 0.01, 50 neurons get there at epoch 2,475 and 20
neurons at epoch 4,684; 3 neurons never do — after 100,000
epochs they are at 2.39. With too few neurons the target is out
of reach, and one of the other rules has to end the run. That is
why real training rarely stops on a fixed loss value.

**Tolerance and patience do not contradict each other.** They
answer different questions, run side by side, and whichever
triggers first ends the run:

- tolerance asks "is it good enough?" and looks at the value of
  the loss;
- patience asks "is it still getting better?" and does not care
  about the value at all.

Patience is the safety net for a target that cannot be reached.
Wave, 3 neurons, tolerance 0.01, 100,000 epochs: without early
stopping the run uses all 100,000 epochs; with it, the run ends
at epoch 2,668 with the loss stalled at 2.71, far above the
target.

All the rules, in the order the figure checks them after every
epoch:

| Rule | The question it answers | Stops when |
|------|-------------------------|------------|
| The loss grew | Is the step too large? | the loss passes 1,000,000 |
| Tolerance | Is it good enough? | the loss falls below the tolerance |
| Early stopping | Is it still getting better? | the best loss has not improved for 1,000 epochs |
| Epochs ran out | Is the budget spent? | the chosen number of epochs is done |
| Stop pressed | — | the reader says so; Train turns into Stop while training runs |

When the loss grew, the figure goes back to the numbers of the
epoch before the limit was passed and says the step was too
large. In every other case it ends on the best weights of the
run, unless that box is unticked.

### The limits

**More neurons than the path needs.** The Tent needs three bends.
Give it fifty neurons and it still draws a tent — the extra
bends add almost nothing. Nothing
breaks, but 151 numbers now do the work of 10. In this figure that
is harmless. With real data it is the door to overfitting
(chapter 9): a model with far more numbers than the data needs
can also learn the noise.

**Bends that end up unused.** A hidden neuron helps only if its
bend lies inside the path. Training can push a bend out past the
end of the path; from there the neuron is either sloped
everywhere, and adds one more plain line, or flat everywhere —
the dead neuron of chapter 13. The readout "bends inside the
path" counts the useful ones. On the wave, 20 neurons end with
19, and 50 with 48.

**More neurons do not always help at once.** In the table above,
10 neurons are hardly better than 6, and 6 neurons run for a
million epochs still end at 0.19. Training has settled into a fit that small
steps cannot improve, although a better one exists. The theorem
promised that good numbers exist, not that the search finds them.

**Outside the path, anything goes.** The layer is fitted only
where a path is drawn. Left and right of it, the line just
continues its last straight piece. Draw a short path in the
middle and look at the edges of the plane.

**One `y` for every `x`.** The path has to be a function, in the
sense of [chapter 10](#10-from-a-table-to-a-function). A circle,
a loop, a line that turns back: all of these have two `y` for one
`x`, and no formula of the form `y = ...` can draw them. That is
why the figure keeps one `y` per `x` and replaces the old one
when you draw over it.

**No jumps.** A sum of hinges is continuous. A sudden jump in the
path can only be followed by a very steep piece, which needs two
bends close together and large numbers — and those are what make
the loss grow at a high learning rate.

### In short

The whole idea so far, in five steps.

- Any continuous function — a curve drawn without lifting the
  pen, where each `x` has one `y` — can be approximated on a
  stretch of `x` as closely as you like by a polygonal line: a
  chain of straight segments.
- One straight line on the plane is the school formula
  `y = kx + b`. From chapter 13 on the slope `k` is written `w`,
  for weight: `y = w*x + b`. It is the same number.
- In machine learning a *neuron* is that formula with one
  addition: `max(0, w*x + b)`. The name is historical: it comes
  from a simplified model of a brain cell. Its graph is no longer
  a straight line but a hinge: zero on one side of the bend at
  `x = -b/w`, and a ray on the other — to the right of the bend
  for a positive `w`, to the left for a negative one.
- A complicated curve needs a polygonal line with many bends, so
  many neurons: one per bend. The whole formula is their weighted
  sum: `y = c0 + c1*max(0, w1*x + b1) + c2*max(0, w2*x + b2) + …`
- `c1`, `c2`, … say how much of each hinge to take, and with
  which sign; `c0` shifts the whole line up or down. The sum is
  computed by one more neuron, the output neuron. All of it
  together is a neural network, and *training* is the search for
  the numbers `w`, `b` and `c`.

### What is still missing

The figure used four update lines. Two of them were explained in
chapter 12. The other two — the ones for the hidden neurons —
were only stated.

The difficulty is real. The error is measured at the output:
`expected - output`. The output neuron sees it directly. A hidden
neuron does not: its hinge is only one of several things added
together, so "how wrong was *I*?" has no direct answer. The
error has to be passed back to it through the output neuron, and
the `ci` in the update is exactly that passing back: a hinge that
counts for much in the answer gets a large share of the error; a
hinge with `ci = 0` gets none.

Working out each number's share of the error by going backwards
from the output is called *backpropagation*. It is the next
chapter.

**Would more layers predict better outside the path?** No. More
layers give bends built from bends, so a deep network draws a
complicated shape with far fewer neurons than one wide layer; but
with these hinges it is still a polygonal line from `x` to `y`,
and past the last point it still continues straight, just as
arbitrarily. Prediction needs inputs that carry information about
what comes next, such as the previous values, and a pattern that
really repeats; depth helps only once those exist.

**Real LLMs: is this the formula modern networks use?** Yes, as
a building block. `y = c0 + c1*max(0, w1*x + b1) + … +
cN*max(0, wN*x + bN)` is still inside every modern network,
LLMs included. What changes is what stands around it:

- *Many inputs.* `x` is a list of numbers, not one, so each
  neuron has a weight for every number in the list, and `w*x`
  becomes a sum over the list. The pieces are then not segments
  of a line but flat patches in a space of many dimensions.
- *Many outputs.* A whole row of output neurons instead of one,
  so the result is a list too.
- *Stacking.* That list is the input of the next such layer, and
  so on, dozens of times. This is the "deep" in deep learning.
- *The bend.* Often a smoothed ReLU such as GELU
  ([chapter 13](#other-activation-functions)): the same idea,
  with a rounded corner.

None of these is introduced yet. They come one at a time in the
next chapters — see ["What comes next"](#what-comes-next).

The kind of network LLMs are built from is called a
*transformer*. It is a stack of identical blocks, and each block
has two halves. One half is exactly this chapter's piece: a
layer of neurons with a bend, and a row of output neurons that
add them up — two tables of weights with an activation between
them. It is called the *feed-forward* part, or the MLP part
(MLP, multilayer perceptron: layers of neurons one after
another). In GPT-style models it holds roughly two thirds of
each block's numbers. The other half this formula does not
cover: *attention*, a different formula that lets the numbers of
one [token](n-gram-language-model.md#4-tokens-and-the-vocabulary)
be mixed with those of the other tokens in the text. Without it
every token would be processed alone.

The idea of this chapter is unchanged in all of it: sums, bends,
and another sum.

## What comes next

Chapter 12 replaced the guessing of chapter 11 with a reasoned
step, for one neuron. Chapter 13 gave that neuron its bend: one
hinge. Chapter 14 added several hinges into a polygonal line and
fitted it to a drawn path — using, for the hidden neurons, a rule
it only stated.

The next chapter explains that rule:

- **Backpropagation.** How the error at the output reaches the
  hidden neurons, so that each `w` and `b` knows which way to
  step — the rule
  ["What is still missing"](#what-is-still-missing) left open.

That is chapter 15: still one `x` and one hidden layer. Then the
network grows towards the real thing, one change per chapter:

- **Chapter 16, more layers** — the outputs of one layer become
  the inputs of the next. Still one `x` and one `y`, so the
  result can still be drawn on the plane.
- **Chapter 17, many inputs and many outputs** — `x` and `y`
  become lists of numbers, and the weights of a layer become a
  table.
- **After that, the MLP language model** — a network of such
  layers that predicts the next token.

Along the way comes the machinery that makes this manageable.
Three new things, each with its purpose, built in the order of
the tasks:

1. **A tensor** — a type that holds many numbers at once, in a
   row or a grid, so that the weights of a whole layer are one
   object and not hundreds of loose variables. It enters with
   the weight tables of chapter 17
   ([task-0003](../tasks/task-0003.md)).
2. **Autograd** (automatic gradients) — a tool that works out the
   direction of the step for every number in any formula, so that
   the reasoning of chapters 12 and 15 no longer has to be done
   by hand ([task-0004](../tasks/task-0004.md)).
3. **An MLP** (multilayer perceptron) — layers of neurons like
   chapter 14's, one after another. It will be the first network
   here trained on text: it predicts the next token, the job the
   count table of Part 1 did
   ([task-0005](../tasks/task-0005.md)).

---

Previous: [N-gram language model](n-gram-language-model.md) · Overview: [{T}](README.md)
