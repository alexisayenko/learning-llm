# Price chart

A layer of neurons fitted to daily closing prices of a share. The
line follows prices that are already known; what that is worth is
in [How scientific is this?](#how-scientific-is-this)

<!-- widget: chart -->
*Interactive figure — a layer of neurons fitted to a price chart: [open it on the live page](https://llm.isayenko.net/chart/#widget-chart).*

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

The range buttons choose how far back the dates go: 1Y, 3Y, 5Y,
or Max for every close there is. The layer always gets 89 points,
so a longer range is a coarser picture — the line under the chart
says how many closes stand behind them.

Daily closing prices, source: stooq.com.

### The shaded cone

Right of the last date there are no prices. The dashed line there
is the layer's formula continued: one number for each date, as if
it knew. The shading next to it shows what is actually known. It
does not come from the layer. It is a random walk built from the
share's own past daily moves, centred on the last close: darker
where the price is more likely to land, with thin lines around
50%, 80% and 95% of the probability. It assumes that future moves
are like past ones and have no direction — a rough textbook
model, not a forecast.

A network can give such a spread itself: it puts out a
probability for each price bin in place of one price. That is
what a language model does over tokens, from the
[counts of chapter 6](../../docs/journal/n-gram-language-model.md#6-the-first-model-count-what-follows-what)
on.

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

Back to [the journal](../../docs/journal/README.md).
