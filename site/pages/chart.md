# Price chart

The layer of
[chapter 14](../../docs/journal/neural-network.md#14-a-layer-many-hinges-make-a-polygonal-line)
again — the same model, the same training, the same controls — on
real numbers: a year of daily closing prices of KO (The Coca-Cola
Company). The x axis is dates and the y axis is the price.
The line on the chart is the layer formula of
[chapter 14](../../docs/journal/neural-network.md#from-one-hinge-to-many),
`y = c0 + c1*max(0, w1*x + b1) + … + cN*max(0, wN*x + bN)`.

Daily closing prices of KO, source: stooq.com.

**This fits the past.** The layer learns one curve through prices
that are already known. Outside the dates of the data its line
simply continues straight. It is not a forecast and not advice.

<!-- widget: chart -->
*Interactive figure — a layer of neurons fitted to a price chart: [open it on the live page](https://llm.isayenko.net/chart/#widget-chart).*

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
