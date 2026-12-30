# Price chart

A layer of neurons fitted to daily closing prices of a share. The
line follows prices that are already known; what that is worth is
in [How scientific is this?](#how-scientific-is-this)

<!-- widget: chart -->
*Interactive figure — a layer of neurons fitted to a price chart: [open it on the live page](https://ai.isayenko.net/llm/chart/#widget-chart).*

## What the chart shows

The layer of
[chapter 14](../../docs/journal/neural-network.md#14-a-layer-many-hinges-make-a-polygonal-line)
again — the same model, the same training, the same controls — on
real numbers: daily closing prices of a share, with a button for
each ticker the page ships. The x axis is dates and the y axis is
the price in dollars. The line on the chart is the layer formula
of
[chapter 14](../../docs/journal/neural-network.md#from-one-hinge-to-many),
`y = c0 + c1*max(0, w1*x + b1) + … + cN*max(0, wN*x + bN)`.

The pointer reads the chart. Drag the plot to pan through
the share's history; the wheel zooms the time scale around the
date under the pointer (hint under the plot: "wheel: zoom · drag:
pan"). The buttons 1Y, 3Y, 5Y and Max are shortcuts for the
length of the window. The layer always gets 89 points, so a
longer window is a coarser picture — the line under the chart
says how many closes stand behind them. Each time the window
changes the layer starts again from a flat line.

"Free draw" turns dragging into drawing, as in chapter 14: draw
your own path on the same dates and prices, or press "Clear" and
start from nothing, then "Train". "Reset" sets the layer back to
a flat line. A ticker button or a range button brings the real
prices back.

Daily closing prices, source: stooq.com.

### The shaded cone

Right of the training data the dashed line is the layer's formula
continued: one number for each date, as if it knew. The amber
shading next to it shows what is actually known. It does not come
from the layer. It is a random walk built from the share's own
past daily moves, centred on the last training close: darker
where the price is more likely to land, with thin lines around
50%, 80% and 95% of the probability. It assumes that future moves
are like past ones and have no direction — a rough textbook
model, not a forecast.

### The ensemble: how much the layer's answer is chance

The amber cone is a formula. The purple fan comes from training.
"Train ensemble" trains the same layer 40 times on the same
prices. Only the start differs: each bend begins at a random
date, and each hinge opens to the right or to the left at random.
The random numbers come from a seed shown next to the button, so
a fan can be repeated.

Every run is drawn. Inside the data the lines nearly coincide:
on the last year of KO, with seed 1, the typical error of the 40
runs lies between $1.09 and $1.75. Past the last date they fan
out: 66 days later they say anything from $84.07 to $101.43,
$17.37 apart. All of them fit the same past about equally well,
and they disagree about what follows.

That spread measures how arbitrary the layer's continuation is.
It is **not** a probability of future prices: the runs do not
differ in what they know about the share, only in where their
bends happened to start. Compare the three things on the chart:

- the dashed line — one run, one number, no spread;
- the purple fan — many runs of the same model, the spread is
  chance in the start;
- the amber cone — no network at all, a formula from past daily
  moves.

A real predictive model is none of these. It would take the
previous prices as its inputs and put out a probability for each
price bin, the way a language model puts out a probability for
each token, from the
[counts of chapter 6](../../docs/journal/n-gram-language-model.md#6-the-first-model-count-what-follows-what)
on. None of this is advice.

### Test it on data it has not seen

A model is judged on data it was not trained on: hold some data
back, train on the rest, measure the error on the held-out part.
That is the difference between
[train loss and validation loss](../../docs/journal/n-gram-language-model.md#train-loss-and-validation-loss)
in chapter 9.

The chart does this in two ways. Pan back in time, and the real
later closes appear in grey to the right of the window. Or open
"Backtest" and move "train until" to the left. Everything right
of the dashed vertical line is held out: the layer and the
ensemble never see it. The line, the fan and the cone all start
at that line and run across prices that really happened.

What it shows for KO, Max range, the last year held out (trained
on 2020-12-18 to 2025-12-10, defaults, seed 1):

| | training part | held-out part |
| --- | --- | --- |
| the single run | $1.83 (3.3%) | $12.80 (15.7%) |
| the median of 40 runs | $1.89 (3.4%) | $13.38 (16.4%) |
| no change from the last training price | — | $15.42 (18.9%) |
| a straight line through the training part | $2.93 (5.2%) | $13.44 (16.5%) |

The error on the held-out year is seven times the training
error. The layer is about as good as a ruler laid through the
training data, and a little better than "no change" — only
because KO rose in that year and both happen to point upwards.
The cone did badly too: of the 258 held-out closes, 10% fell
inside its 50% range, 35% inside the 80% range and 81% inside the
95% range. The share rose faster than a walk with no direction
allows for.

This is one share and one split. Another window gives other
numbers, sometimes with the layer behind both baselines; try it.
It is not evidence that the layer can or cannot predict, and it
is not advice.

## How scientific is this?

**The method is real.** This is textbook material, not a
simplification that lies. A layer of `max(0, w*x + b)` neurons
fitted by gradient descent is what real networks are made of.
Early stopping, keeping the best weights, a learning rate that is
too large, more numbers in the model than points in the data:
all of these are everyday problems in the field. And the claim
behind the figure is a proven theorem — with enough hidden
neurons, one hidden layer can come as close as you like to any
continuous path. It is the *universal approximation theorem* of
[chapter 14](../../docs/journal/neural-network.md#more-neurons-more-bends-a-closer-fit).

**The price chart is a demo, not science.** Fitting a date to a
price shows that the layer can trace an arbitrary curve, and
nothing more. It fits the past: the layer learns one curve
through prices that are already known. The line has no predictive
content — outside the dates of the data it simply continues
straight, and the dashed part of it is arbitrary.

A scientific test of a forecasting model holds back data the
model never saw and measures the error there. Here the loss is
measured on the same points the layer was trained on — the
difference between
[train loss and validation loss](../../docs/journal/n-gram-language-model.md#train-loss-and-validation-loss)
in chapter 9. And time by itself explains nothing about a price,
so the model has no reason to work beyond the data.

**So:** it is honest as a way to see how networks fit curves. It
would be nonsense only if it were presented as market
prediction, and this page does not do that. It is not a forecast
and not advice.

### Can anyone predict the market?

Mostly not, with narrow exceptions — and none of them look like
"tomorrow's price from a chart". This is general background, not
investment advice.

- **Why it is hard.** Prices already reflect what is publicly
  known. A pattern that reliably predicted them would be traded
  on until it disappeared. This is the efficient-market idea, and
  for public information the evidence largely supports it.
- **What the evidence shows.** Over long periods and after fees,
  most professionally managed funds fail to beat a plain index
  fund.
- **Where prediction does exist.** A few quantitative firms earn
  steady returns from tiny, short-lived statistical edges, using
  speed, very large data and low costs. The edges are small, fade
  quickly, and do not scale down to one person with a laptop.
- **What is predictable.** Broad properties more than direction:
  volatile periods come in clusters, and diversified markets have
  risen over decades. Neither tells you next month's price.

"Nobody can" is close to true for the kind of prediction people
usually mean.

## Would more layers predict better?

No. More layers improve the fit inside the data, not what the
line does beyond it.

- **What depth buys.** Bends built from bends: a deep network
  draws a complicated shape with far fewer neurons than one wide
  layer needs.
- **What stays the same.** With these hinges it is still a
  polygonal line from a date to a price. Past the last data point
  it still continues straight, and just as arbitrarily.
- **What prediction needs.** Inputs that carry information about
  the future, such as the previous values, and a pattern that
  really repeats. Depth helps only once those exist. In daily
  stock prices that pattern is mostly absent, which is why even
  large models do not predict them reliably.

## Is the market the hardest thing to predict?

One of the hardest — but not because people are unpredictable.
It is hard because the market resists prediction. This is
general background, not advice.

- **People are fairly predictable.** How many take the metro on
  a Monday, how much ice cream sells in the heat, which word you
  will type next: a crowd is stable on average.
- **A prediction changes the thing it predicts.** If everyone
  learns that a share will rise tomorrow, they buy it today and
  it rises today. A successful forecast destroys itself.
- **It is a competition.** Other predictors, with more data and
  more speed, play against you. The weather does not adapt to the
  forecaster; the market does.
- **There is little signal.** The useful regularity in prices is
  tiny against the noise, and it changes over time.

Some things are harder in the pure sense: the weather beyond two
weeks, earthquakes, the course of history. There chaos gets in
the way — small causes, large effects. The market is hard in its
own way: it is a system that learns along with you.

Back to [the journal](../../docs/journal/README.md).
