import { num, plane, squareGeo, xLimit, yLimit } from './plane.js';
import { chartGeo, coneAt, coneMarks, dataEnd, datedAxes, dateOf, dayAt, frameOf, lastYears, looksLikeSeries, money, parseSeries, priceAt, resample, seriesFileLimit, spreadOf } from './series.js';

const relu = (sum) => Math.max(0, sum);

export function newLayer(count, from, to) {
  const hidden = [];
  for (let i = 0; i < count; i++) {
    const bend = from + ((to - from) * (i + 0.5)) / count;
    hidden.push({ weight: 1, bias: -bend });
  }
  return { hidden, output: { weights: hidden.map(() => 0), bias: 0 } };
}

function predict(layer, x) {
  const { hidden, output } = layer;
  const { weights } = output;
  let y = output.bias;
  for (let i = 0; i < hidden.length; i++) {
    const sum = hidden[i].weight * x + hidden[i].bias;
    if (sum > 0) y += weights[i] * sum;
  }
  return y;
}

function adjustWeights(layer, x, expected, learningRate) {
  const { hidden, output } = layer;
  const { weights } = output;
  const error = expected - predict(layer, x);
  output.bias += learningRate * error;
  for (let i = 0; i < hidden.length; i++) {
    const neuron = hidden[i];
    const hinge = neuron.weight * x + neuron.bias;
    if (!(hinge > 0)) continue;
    const share = error * weights[i];
    weights[i] += learningRate * error * hinge;
    neuron.bias += learningRate * share;
    neuron.weight += learningRate * share * x;
  }
}

export function trainEpoch(layer, points, learningRate) {
  for (const { x, y } of points) adjustWeights(layer, x, y, learningRate);
}

export function loss(layer, points) {
  let sum = 0;
  for (const { x, y } of points) sum += (y - predict(layer, x)) ** 2;
  return sum / points.length;
}

const columnStep = 0.25;
const columns = Math.round((2 * xLimit) / columnStep) + 1;
const columnX = (index) => -xLimit + index * columnStep;
const columnOf = (x) => Math.max(0, Math.min(columns - 1, Math.round((x + xLimit) / columnStep)));
const dataColumns = columnOf(dataEnd) + 1;
export const pointsOf = (path) => path.flatMap((y, index) => (y === null ? [] : [{ x: columnX(index), y }]));

export const shapes = {
  wave: { label: 'Wave', y: (x) => 5 * Math.sin(x / 2.2) },
  tent: { label: 'Tent', y: (x) => Math.max(-6, 7 - 1.3 * Math.abs(x)) },
  step: { label: 'Step', y: (x) => -5 + 10 / (1 + Math.exp(-1.2 * x)) },
};
export const shapePath = (shape) => Array.from({ length: columns }, (_, index) => Number(shape.y(columnX(index)).toFixed(2)));

const fileHeader = 'x\ty';
const fileLimit = 100000;
const rowLimit = 1000;
const numeric = /^[-+]?(\d+\.?\d*|\.\d+)$/;

export function pathText(path) {
  return [fileHeader, ...pointsOf(path).map(({ x, y }) => `${x}\t${y}`)].join('\n') + '\n';
}

export function parsePath(text, lastX = xLimit) {
  if (text.length > fileLimit) return { error: 'the file is too large for a path' };
  const rows = text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
  if (rows[0] === fileHeader) rows.shift();
  if (!rows.length) return { error: 'the file has no points' };
  if (rows.length > rowLimit) return { error: `the file has more than ${rowLimit} rows` };
  const path = Array.from({ length: columns }, () => null);
  for (const [index, row] of rows.entries()) {
    const fields = row.split('\t');
    if (fields.length !== 2 || !fields.every((field) => numeric.test(field.trim()))) {
      return { error: `row ${index + 1} is not two numbers, x and y, with a tab between them` };
    }
    const [x, y] = fields.map(Number);
    if (lastX < xLimit && columnX(columnOf(x)) > lastX) {
      return { error: `row ${index + 1} has x = ${x}, past the last date of the data, x = ${lastX}; this page keeps that part of the plane free of data` };
    }
    path[columnOf(x)] = Number(Math.max(-yLimit, Math.min(yLimit, y)).toFixed(2));
  }
  return { path };
}

export const count = (value) => value.toLocaleString('en-US');
const small = (value) => (value === 0 ? 'off' : String(value));
export const rateText = (value) => value.toFixed(6).replace(/0+$/, '');
const neuronCounts = [...Array.from({ length: 20 }, (_, index) => index + 1), 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 250, 300, 400, 500, 750, 1000];
const epochCounts = [10, 100, 1000, 10000, 100000, 1000000];
const rates = [0.000001, 0.00001, 0.0001, 0.001, 0.01];
const tolerances = [0, 0.0001, 0.001, 0.01, 0.1, 1, 10];
const lossLimit = 1e6;
export const patience = 1000;
export const tableCap = 100;
export const partsCap = 100;
const frameBudget = 12;
const tableInterval = 150;
const wideTableInterval = 600;
const palette = 6;
export const lossText = (value) => {
  if (value >= 1e6) return value.toExponential(1);
  if (value >= 1) return value.toFixed(2);
  if (value >= 0.001 || value === 0) return value.toFixed(4);
  return value.toFixed(Math.min(12, 1 - Math.floor(Math.log10(value))));
};

const bendOf = (neuron) => (neuron.weight === 0 ? null : -neuron.bias / neuron.weight);
const onPlane = (bend) => bend !== null && Math.abs(bend) <= xLimit;
const colour = (i) => `var(--part-${(i % palette) + 1})`;
const copyOf = (layer) => ({ hidden: layer.hidden.map((neuron) => ({ ...neuron })), output: { weights: [...layer.output.weights], bias: layer.output.bias } });
function copyInto(target, source) {
  for (let i = 0; i < source.hidden.length; i++) {
    target.hidden[i].weight = source.hidden[i].weight;
    target.hidden[i].bias = source.hidden[i].bias;
    target.output.weights[i] = source.output.weights[i];
  }
  target.output.bias = source.output.bias;
}
const fixed = (value) => (Math.abs(value) >= 1000 ? value.toExponential(2) : value.toFixed(3)).replace('-', '−');
const bendText = (neuron) => {
  const bend = bendOf(neuron);
  if (bend === null) return 'none';
  return onPlane(bend) ? fixed(bend) : 'outside';
};
const visible = (value) => Math.max(-1e5, Math.min(1e5, value));
const polyline = (g, xs, y) => xs.map((x, i) => `${i ? 'L' : 'M'}${g.sx(x).toFixed(1)} ${g.sy(visible(y(x))).toFixed(1)}`).join('');

function bendsIn(layer, from, to) {
  return layer.hidden.map(bendOf).filter((bend) => bend !== null && bend > from && bend < to).sort((a, b) => a - b);
}

const layerPath = (g, layer, from = -xLimit, to = xLimit) => polyline(g, [from, ...bendsIn(layer, from, to), to], (x) => predict(layer, x));

function partPath(g, layer, i, hot) {
  const neuron = layer.hidden[i];
  const bend = bendOf(neuron);
  const xs = onPlane(bend) ? [-xLimit, bend, xLimit] : [-xLimit, xLimit];
  const d = polyline(g, xs, (x) => layer.output.weights[i] * relu(neuron.weight * x + neuron.bias));
  const dot = onPlane(bend) ? `<circle class="bend" cx="${g.sx(bend).toFixed(1)}" cy="${g.sy(0).toFixed(1)}" r="${hot ? 3.5 : 2}" style="fill:${colour(i)}"/>` : '';
  return `<g${hot ? ' class="hot"' : ''}><path class="part" d="${d}" style="stroke:${colour(i)}"/>${dot}</g>`;
}

const partStride = (neurons) => Math.ceil(neurons / partsCap);

function partPaths(g, layer, all, hot) {
  const neurons = layer.hidden.length;
  const many = neurons > 50;
  const stride = partStride(neurons);
  const faint = Math.max(many ? 0.2 : 0.35, Math.min(0.9, 6 / neurons));
  const rest = all ? layer.hidden.map((_, i) => (i === hot || i % stride ? '' : partPath(g, layer, i, false))).join('') : '';
  return `<g${many ? ' class="many"' : ''} opacity="${(hot === null ? faint : faint * 0.6).toFixed(2)}">${rest}</g>${hot !== null && hot < neurons ? partPath(g, layer, hot, true) : ''}`;
}

const partsNote = (neurons) => (neurons > partsCap ? ` With ${count(neurons)} neurons only every ${partStride(neurons) === 2 ? 'second' : `${partStride(neurons)}th`} part is drawn, ${count(Math.ceil(neurons / partStride(neurons)))} thin lines in all; the solid line still adds up all ${count(neurons)}.` : '');

const weightCells = (layer, i) => [fixed(layer.hidden[i].weight), fixed(layer.hidden[i].bias), bendText(layer.hidden[i]), fixed(layer.output.weights[i])];

const weightRows = (layer, rows) =>
  layer.hidden
    .slice(0, rows)
    .map((_, i) => `<tr data-neuron="${i}"><th scope="row"><span class="swatch" style="background:${colour(i)}"></span>${i + 1}</th>${weightCells(layer, i).map((text) => `<td>${text}</td>`).join('')}</tr>`)
    .join('');

function targetPath(g, path) {
  let d = '';
  let open = false;
  path.forEach((y, index) => {
    if (y === null) {
      open = false;
      return;
    }
    const point = `${g.sx(columnX(index)).toFixed(1)} ${g.sy(y).toFixed(1)}`;
    d += open ? `L${point}` : `M${point}h0`;
    open = true;
  });
  return d;
}

function formula(neurons) {
  const term = (i) => `c${i}·max(0, w${i}·x + b${i})`;
  if (neurons === 1) return `y = c0 + ${term(1)}`;
  if (neurons === 2) return `y = c0 + ${term(1)} + ${term(2)}`;
  return `y = c0 + ${term(1)} + … + ${term(neurons)}`;
}

export function rangeOf(points) {
  return points.length ? [points[0].x, points.at(-1).x] : [-xLimit, xLimit];
}

function usedBends(layer, points) {
  const [from, to] = rangeOf(points);
  return `${bendsIn(layer, from, to).length} of ${layer.hidden.length}`;
}

function trained(path, neurons, epochs, learningRate) {
  const points = pointsOf(path);
  const layer = newLayer(neurons, ...rangeOf(points));
  const best = copyOf(layer);
  let bestLoss = Infinity;
  let bestAt = 0;
  for (let epoch = 1; epoch <= epochs; epoch++) {
    trainEpoch(layer, points, learningRate);
    const now = loss(layer, points);
    if (now < bestLoss) {
      bestLoss = now;
      bestAt = epoch;
      copyInto(best, layer);
    }
  }
  return { layer: best, bestLoss, bestAt };
}

export function loadSeries(source, range) {
  const series = lastYears(source.series, range?.years ?? 0);
  const frame = frameOf(series, source.prefix);
  if (!frame) return { error: 'its prices do not fit the plane' };
  const { label, title, origin } = source;
  return { frame: { ...frame, label, title, origin, all: source.series.length, range: range?.label ?? null, spread: spreadOf(series) }, path: resample(series, frame, columnX, columns) };
}

const countsText = (neurons, points) => `${count(3 * neurons + 1)} numbers and ${count(neurons)} ${neurons === 1 ? 'bend' : 'bends'} for ${count(points)} ${points === 1 ? 'point' : 'points'} of the path.`;
const memorises = (neurons, points) => points >= 2 && neurons + 2 >= points;

export function layerFigure({ name, presets = {}, datasets = {}, ranges = [], start, startRange, defaults, clear = true, parts = true, equation = true, texts }) {
  const dated = Object.keys(datasets).length > 0;
  const lastX = dated ? dataEnd : xLimit;
  const lastColumn = dated ? dataColumns - 1 : columns - 1;
  const id = (part) => `${name}-${part}`;
  const settings = {
    neurons: { label: 'neurons', values: neuronCounts, start: defaults.neurons, text: String },
    epochs: { label: 'epochs', values: epochCounts, start: defaults.epochs, text: count },
    rate: { label: 'learning rate', values: rates, start: defaults.rate, text: rateText },
    tolerance: { label: 'tolerance', values: tolerances, start: 0, text: small },
  };

  const parsed = new Map();
  const sourceOf = (key) => {
    if (!parsed.has(key)) {
      const { csv, prefix, label, company, source } = datasets[key];
      parsed.set(key, { key, series: parseSeries(csv).series, prefix, label, title: `${label} — ${company}`, origin: source });
    }
    return parsed.get(key);
  };
  const rangeOfKey = (key) => ranges.find((range) => range.key === key) ?? null;
  const load = (key) => (dated ? loadSeries(sourceOf(key), rangeOfKey(startRange)) : { frame: null, path: shapePath(presets[key]) });
  const opening = () => {
    const { frame, path } = load(start);
    return { frame, path, run: trained(path, defaults.neurons, defaults.epochs, defaults.rate) };
  };
  const geoOf = (frame, width = 1200, height = 600) => (dated ? chartGeo(frame, width, height) : squareGeo);

  const offBy = (frame, value, points) => {
    if (!frame) return num(Math.sqrt(value), 2);
    const error = Math.sqrt(value) * frame.step;
    const mean = points.reduce((sum, { y }) => sum + priceAt(frame, y), 0) / points.length;
    return `${money(frame, error)}${mean > 0 ? ` (${num((100 * error) / mean, 1)}%)` : ''}`;
  };
  const lineOf = (g, layer) => layerPath(g, layer, -xLimit, lastX);
  const frameNote = (frame) => {
    const days = (frame.to - frame.from) / (dataColumns - 1);
    const per = frame.rows / dataColumns;
    const cut = frame.range && frame.rows < frame.all ? `the last ${count(frame.rows)} of ${count(frame.all)} closes (range ${frame.range})` : `${count(frame.rows)} closes${frame.range ? `, all there are (range ${frame.range})` : ''}`;
    const dropped = per > 1.05 ? `about ${num(per, 1)} closes for each point. The closes between two points are left out, not averaged, so the peaks and dips between them are lost` : 'about as many points as closes';
    return `Dates and prices are those of ${frame.label}${frame.origin ? `, source: ${frame.origin}` : ''}: ${cut}, ${dateOf(frame.from)} to ${dateOf(frame.to)}, lowest ${money(frame, frame.low)}, highest ${money(frame, frame.high)}. The path is ${dataColumns} points resampled from them, one point per about ${num(days, 1)} days, each read off the straight line between the two nearest closes — ${dropped}. Inside the layer the numbers are plane units, not dates and prices: x = −${xLimit} is ${dateOf(frame.from)} and x = ${dataEnd} is ${dateOf(frame.to)}; y = 0 is ${money(frame, frame.mid)} and one unit of y is ${money(frame, frame.step)}.`;
  };
  const titleOf = (frame) => `${frame.title} · daily closes, ${dateOf(frame.from)} to ${dateOf(frame.to)}`;
  const cursorTexts = (frame, path, layer, column, pointerY) => {
    const x = columnX(column);
    const line = priceAt(frame, predict(layer, x));
    const actual = path[column] === null ? null : priceAt(frame, path[column]);
    const gap = actual === null ? null : line - actual;
    return {
      date: dateOf(dayAt(frame, x)),
      pointer: pointerY === null ? '—' : money(frame, priceAt(frame, pointerY)),
      actual: actual === null ? (x > dataEnd ? 'no data here' : 'no path here') : money(frame, actual),
      line: money(frame, line),
      gap: gap === null ? '—' : `${gap < 0 ? '' : '+'}${money(frame, gap)}`,
    };
  };
  const coneOf = (g, frame, edited, cell) => (frame.spread && !edited ? coneMarks(frame, g, cell) : '');
  const coneText = (frame, layer, column, edited) => {
    if (edited) return 'No cone: the path was drawn by hand or imported in plane units, so there are no closes to take daily moves from. A ticker or a range button brings it back.';
    if (!frame.spread) return 'No cone: the closes are too few or do not move.';
    const x = columnX(column);
    const daily = `one day's move has a standard deviation of ${num(100 * frame.spread.sigma, 2)}% in these ${count(frame.rows)} closes`;
    if (x <= dataEnd) return `The cone: ${daily}. Move the pointer into the band to read its ranges at a date.`;
    const { days, steps, ranges } = coneAt(frame, x);
    const range = (share) => {
      const { low, high } = ranges.find((item) => item.share === share);
      return `${share}% ${money(frame, low)} to ${money(frame, high)}`;
    };
    return `The cone at ${dateOf(dayAt(frame, x))}, ${Math.round(days)} calendar days or about ${Math.round(steps)} trading days after the last close of ${money(frame, frame.spread.last)}: ${range(50)}, ${range(80)}, ${range(95)}. The layer's dashed line says ${money(frame, priceAt(frame, predict(layer, x)))}, one number with no spread.`;
  };
  const cursorMarks = (g, path, layer, column) => {
    const x = g.sx(columnX(column)).toFixed(1);
    const dot = (kind, y) => `<circle class="cursor-${kind}" cx="${x}" cy="${g.sy(visible(y)).toFixed(1)}" r="4"/>`;
    return `<path class="cursor-line" d="M${x} ${g.top}V${g.bottom}"/>${path[column] === null ? '' : dot('path', path[column])}${dot('dot', predict(layer, columnX(column)))}`;
  };

  const slider = (key) => {
    const { label, values, start: value, text } = settings[key];
    return `<div class="widget-slider">
<label for="${id(key)}">${label} = <output id="${id(`${key}-value`)}" for="${id(key)}">${text(value)}</output></label>
<input type="range" id="${id(key)}" min="0" max="${values.length - 1}" step="1" value="${values.indexOf(value)}" aria-valuetext="${text(value)}">
</div>`;
  };
  const readout = (key, label, value) => `<div><dt>${label}</dt><dd id="${id(key)}">${value}</dd></div>`;
  const context = { settings, count, rateText, patience, lossText, offBy, dataColumns, tableCap, partsCap };

  function html() {
    const { frame, path, run } = opening();
    const g = geoOf(frame);
    const points = pointsOf(path);
    const { layer } = run;
    const neurons = defaults.neurons;
    const now = loss(layer, points);
    const cursor = dated ? cursorTexts(frame, path, layer, lastColumn, null) : null;
    const buttons = [
      ...Object.entries(datasets).map(([key, { label }]) => `<button type="button" data-preset="${key}" aria-pressed="${key === start}">${label}</button>`),
      ...Object.entries(presets).map(([key, { label }]) => `<button type="button" data-preset="${key}">${label}</button>`),
      clear ? `<button type="button" id="${id('clear')}">Clear</button>` : '',
      `<button type="button" id="${id('export')}" aria-label="Export the path as a file">Export</button>`,
      `<button type="button" id="${id('import')}" aria-label="Import a path from a file">Import</button>`,
    ].filter(Boolean);
    const pathButtons = `${ranges.length ? `<div class="widget-presets widget-ranges" role="group" aria-label="Range of dates" hidden>
<span>range</span>
${ranges.map(({ key, label, hint }) => `<button type="button" data-range="${key}" aria-pressed="${key === startRange}" aria-label="${hint}">${label}</button>`).join('\n')}
</div>
` : ''}<div class="widget-presets" role="group" aria-label="Path" hidden>
${buttons.join('\n')}
<input type="file" id="${id('file')}" accept="${dated ? '.csv,text/csv,' : ''}.tsv,.txt,text/tab-separated-values,text/plain" aria-label="A path file to import" hidden>
</div>
`;
    return `<p class="widget-equation">${equation ? `<code>${formula(neurons)}</code>` : titleOf(frame)}</p>
<div class="widget-plot">${plane({
      id: id('plot-area'),
      attrs: `class="draw" role="img"${dated ? ' tabindex="0"' : ''} aria-label="${texts.plotLabel}"`,
      axes: dated ? datedAxes(frame, g) : null,
      geo: g,
      content: `<g class="parts">${partPaths(g, layer, false, null)}</g>${dated ? `\n<g class="cone-marks">${coneOf(g, frame, false, 12)}</g>` : ''}
<path class="target" d="${targetPath(g, path)}"/>
<path class="best-line" d=""/>
<path class="line" d="${lineOf(g, layer)}"/>${dated ? `\n<path class="extension" d="${layerPath(g, layer, dataEnd, xLimit)}"/>\n<g class="cursor">${cursorMarks(g, path, layer, lastColumn)}</g>` : ''}`,
    })}</div>
${dated ? pathButtons : ''}${dated ? `<dl class="widget-readout widget-pointer">
${readout('at-date', 'date', cursor.date)}
${readout('at-pointer', 'pointer', cursor.pointer)}
${readout('at-actual', 'path', cursor.actual)}
${readout('at-line', 'layer', cursor.line)}
${readout('at-gap', 'layer − path', cursor.gap)}
</dl>
<p class="widget-frame cone-legend" aria-hidden="true">the shading in the band: more likely <span></span> less likely</p>
<p class="widget-frame widget-cone" id="${id('cone')}">${coneText(frame, layer, lastColumn, false)}</p>
<p class="widget-frame" id="${id('frame')}">${frameNote(frame)}</p>
` : pathButtons}<div class="widget-controls widget-pairs" hidden>
${slider('neurons')}
${slider('epochs')}
${slider('rate')}
${slider('tolerance')}
</div>
<p class="widget-count"><span id="${id('count')}">${countsText(neurons, points.length)}</span> <strong id="${id('warning')}" role="status" aria-live="polite"></strong></p>
<label class="widget-toggle" for="${id('early')}" hidden><input type="checkbox" id="${id('early')}"> early stopping: stop when the loss has not improved for ${count(patience)} epochs</label>
<label class="widget-toggle" for="${id('keep')}" hidden><input type="checkbox" id="${id('keep')}" checked> keep the best weights of the run</label>
${parts ? `<label class="widget-toggle" for="${id('parts')}" hidden><input type="checkbox" id="${id('parts')}"> show each neuron's part of the sum</label>
<p class="widget-legend" hidden>Solid line: the layer's output — the sum. ${texts.bestLegend} Thin coloured lines: each neuron's part of it, <code>c·max(0, w·x + b)</code>, its hinge times its output weight. Dots: where each hinge bends. At any <code>x</code>, the thin lines added together, plus <code>c0</code>, give the solid line.<span id="${id('parts-note')}">${partsNote(neurons)}</span></p>` : ''}
<div class="widget-actions" hidden>
<button type="button" id="${id('train')}">Train</button>
<button type="button" id="${id('reset')}">Reset</button>
</div>
<dl class="widget-readout">
${readout('epoch', 'epoch', count(defaults.epochs))}
${readout('loss', 'loss', lossText(now))}
${readout('best', 'best loss', lossText(run.bestLoss))}
${readout('best-at', 'best at epoch', count(run.bestAt))}${dated ? `\n${readout('off', 'typical error', offBy(frame, now, points))}` : ''}
${readout('parameters', 'parameters', 3 * neurons + 1)}
${readout('bends', 'bends inside the path', usedBends(layer, points))}
</dl>
${parts ? '' : `<details class="widget-details"><summary>The numbers of the layer</summary>`}
<p class="widget-weights-note">${texts.weightsNote} The output neuron's bias: <code>c0 = <span id="${id('c0')}">${fixed(layer.output.bias)}</span></code>.</p>
<div class="table-wrap widget-weights" tabindex="0" role="region" aria-label="The numbers of the layer"><table>
<thead><tr><th scope="col" aria-label="neuron">#</th><th scope="col"><code>w</code></th><th scope="col"><code>b</code></th><th scope="col">bend <code>x</code></th><th scope="col"><code>c</code></th></tr></thead>
<tbody>${weightRows(layer, tableCap)}</tbody>
</table></div>
<label class="widget-toggle" for="${id('all-rows')}" hidden><input type="checkbox" id="${id('all-rows')}"> <span id="${id('rows-note')}"></span></label>${parts ? '' : '</details>'}
<p class="widget-status" role="status" hidden>${texts.startStatus({ ...context, run, frame, now, points })}</p>
<figcaption>${texts.caption(context)}</figcaption>
<noscript><p>${texts.noscript(context)}</p></noscript>`;
  }

  function mount() {
    for (const figure of document.querySelectorAll(`[data-widget="${name}"]`)) {
      const find = (part) => figure.querySelector(`#${id(part)}`);
      const svg = figure.querySelector('svg');
      const trainButton = find('train');
      const status = figure.querySelector('.widget-status');
      const partsToggle = find('parts');
      const earlyToggle = find('early');
      const keepToggle = find('keep');
      const rowsToggle = find('all-rows');
      const inputs = { neurons: find('neurons'), epochs: find('epochs'), rate: find('rate'), tolerance: find('tolerance') };
      const chosen = (key) => settings[key].values[inputs[key].value];
      const first = opening();
      let { frame, path } = first;
      let g = geoOf(frame);
      let source = dated ? sourceOf(start) : null;
      let range = rangeOfKey(startRange);
      let points = pointsOf(path);
      let { layer, bestLoss, bestAt } = first.run;
      let best = copyOf(layer);
      let before = copyOf(layer);
      let epoch = defaults.epochs;
      let batch = 1;
      let frameId = 0;
      let lastSketch = null;
      let hot = null;
      let tableAt = 0;
      let cursor = { column: lastColumn, y: null };
      let edited = false;
      const tbody = figure.querySelector('.widget-weights tbody');
      const shownRows = () => (rowsToggle.checked ? layer.hidden.length : Math.min(tableCap, layer.hidden.length));

      const drawParts = () => {
        if (parts) figure.querySelector('.parts').innerHTML = partPaths(g, layer, partsToggle.checked, hot);
      };

      const drawTable = () => {
        tableAt = performance.now();
        const rows = shownRows();
        if (tbody.rows.length !== rows) tbody.innerHTML = weightRows(layer, rows);
        for (let i = 0; i < rows; i++) {
          const cells = tbody.rows[i].cells;
          weightCells(layer, i).forEach((text, cell) => {
            if (cells[cell + 1].textContent !== text) cells[cell + 1].textContent = text;
          });
        }
        find('c0').textContent = fixed(layer.output.bias);
      };

      const drawCounts = () => {
        const neurons = layer.hidden.length;
        const warn = memorises(neurons, points.length);
        find('count').textContent = countsText(neurons, points.length);
        const text = warn ? `With as many bends as points the line can pass through every point. That is memorising, not learning${texts.memoriseHint}.` : '';
        if (find('warning').textContent !== text) find('warning').textContent = text;
        figure.querySelector('.widget-count').classList.toggle('warning', warn);
        rowsToggle.parentElement.hidden = neurons <= tableCap;
        find('rows-note').textContent = `show all ${count(neurons)} rows of the table (it shows the first ${tableCap})`;
        if (parts) find('parts-note').textContent = partsNote(neurons);
      };

      const drawCursor = () => {
        if (!dated) return;
        figure.querySelector('.cursor').innerHTML = cursorMarks(g, path, layer, cursor.column);
        const text = cursorTexts(frame, path, layer, cursor.column, cursor.y);
        for (const key of Object.keys(text)) find(`at-${key}`).textContent = text[key];
        const cone = coneText(frame, layer, cursor.column, edited);
        if (find('cone').textContent !== cone) find('cone').textContent = cone;
      };

      const idle = () => (points.length < 2 ? texts.empty : 'Press Train to fit the layer to the path.');

      const draw = () => {
        if (equation) figure.querySelector('.widget-equation code').textContent = formula(layer.hidden.length);
        figure.querySelector('.target').setAttribute('d', targetPath(g, path));
        figure.querySelector('.line').setAttribute('d', lineOf(g, layer));
        if (dated) figure.querySelector('.extension').setAttribute('d', layerPath(g, layer, dataEnd, xLimit));
        const current = points.length ? loss(layer, points) : NaN;
        figure.querySelector('.best-line').setAttribute('d', bestLoss < current ? lineOf(g, best) : '');
        drawParts();
        if (!frameId || performance.now() - tableAt > (shownRows() > 2 * tableCap ? wideTableInterval : tableInterval)) drawTable();
        find('epoch').textContent = count(epoch);
        find('loss').textContent = points.length ? lossText(current) : '—';
        find('best').textContent = bestLoss < Infinity ? lossText(bestLoss) : '—';
        find('best-at').textContent = bestLoss < Infinity ? count(bestAt) : '—';
        if (dated) find('off').textContent = points.length ? offBy(frame, current, points) : '—';
        find('parameters').textContent = 3 * layer.hidden.length + 1;
        find('bends').textContent = usedBends(layer, points);
        drawCounts();
        drawCursor();
      };

      const setBusy = (busy) => {
        trainButton.textContent = busy ? 'Stop' : 'Train';
        for (const input of Object.values(inputs)) input.disabled = busy;
      };

      const stop = (message) => {
        cancelAnimationFrame(frameId);
        frameId = 0;
        setBusy(false);
        status.textContent = message;
        draw();
      };

      const forgetBest = () => {
        bestLoss = Infinity;
        bestAt = epoch;
      };

      const setHot = (next) => {
        if (next === hot) return;
        tbody.rows[hot]?.classList.remove('hot');
        hot = next;
        tbody.rows[hot]?.classList.add('hot');
        drawParts();
      };

      const reset = () => {
        setHot(null);
        layer = newLayer(chosen('neurons'), ...rangeOf(points));
        best = copyOf(layer);
        before = copyOf(layer);
        epoch = 0;
        batch = 1;
        forgetBest();
      };

      const finish = (lead, hint) => {
        const last = loss(layer, points);
        let kept = '';
        if (bestLoss < last) {
          if (keepToggle.checked) {
            copyInto(layer, best);
            const gain = lossText(bestLoss) === lossText(last) ? 'the last epoch was worse by less than the loss shows' : `loss ${lossText(bestLoss)}, against ${lossText(last)} at the last epoch`;
            kept = ` Restored the weights from epoch ${count(bestAt)}, the best of the run: ${gain}.`;
          } else {
            kept = ` The line shows the last epoch, loss ${lossText(last)}; the best was ${lossText(bestLoss)} at epoch ${count(bestAt)}, and “keep the best weights” is off.`;
          }
        }
        const now = loss(layer, points);
        stop(`${lead}${kept} Loss ${lossText(now)}: the line is about ${offBy(frame, now, points)} away from the path on average, with ${usedBends(layer, points)} bends inside the path. ${hint}`);
      };

      const step = () => {
        const epochs = chosen('epochs');
        const learningRate = chosen('rate');
        const tolerance = chosen('tolerance');
        const started = performance.now();
        for (let i = 0; i < Math.floor(batch) && performance.now() - started < frameBudget; i++) {
          copyInto(before, layer);
          trainEpoch(layer, points, learningRate);
          epoch++;
          const now = loss(layer, points);
          if (!(now < lossLimit)) {
            copyInto(layer, before);
            return stop(`Stopped at epoch ${count(epoch)} of ${count(epochs)}: the learning rate ${rateText(learningRate)} is too large for this path and ${layer.hidden.length} neurons. Every step jumped further past the target, and the loss grew past ${count(lossLimit)}. Try a smaller rate, or fewer neurons.`);
          }
          if (now < bestLoss) {
            bestLoss = now;
            bestAt = epoch;
            copyInto(best, layer);
          }
          if (now < tolerance) {
            return finish(`Stopped at epoch ${count(epoch)} of ${count(epochs)}: the loss fell below the tolerance ${small(tolerance)}.`, 'Press Train to start again.');
          }
          if (earlyToggle.checked && epoch - bestAt >= patience) {
            return finish(`Early stopping at epoch ${count(epoch)} of ${count(epochs)}: no improvement for ${count(patience)} epochs; best loss ${lossText(bestLoss)} at epoch ${count(bestAt)}.`, 'More neurons may bring it closer.');
          }
          if (epoch >= epochs) {
            return finish(`The epochs ran out at epoch ${count(epoch)}.`, 'More neurons or more epochs may bring it closer.');
          }
        }
        batch *= 1.04;
        draw();
        frameId = requestAnimationFrame(step);
      };

      trainButton.addEventListener('click', () => {
        if (frameId) {
          return finish(`Stopped by hand at epoch ${count(epoch)} of ${count(chosen('epochs'))}.`, 'Press Train to start again.');
        }
        if (points.length < 2) return stop(idle());
        reset();
        setBusy(true);
        status.textContent = 'Training…';
        draw();
        frameId = requestAnimationFrame(step);
      });

      find('reset').addEventListener('click', () => {
        reset();
        stop(idle());
      });

      const fit = () => {
        const box = svg.getBoundingClientRect();
        if (!box.width || !box.height) return false;
        g = geoOf(frame, Math.round(box.width), Math.round(box.height));
        svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
        const clip = svg.querySelector('clipPath rect');
        for (const [key, value] of Object.entries({ x: g.left, y: g.top, width: g.right - g.left, height: g.bottom - g.top })) clip.setAttribute(key, value);
        figure.querySelector('.axes').innerHTML = datedAxes(frame, g);
        figure.querySelector('.cone-marks').innerHTML = coneOf(g, frame, edited);
        return true;
      };

      const setPath = (next, nextFrame = frame) => {
        path = next;
        points = pointsOf(path);
        if (dated && (nextFrame !== frame || !edited)) {
          edited = nextFrame === frame;
          frame = nextFrame;
          fit();
          find('frame').textContent = frameNote(frame);
          if (!equation) figure.querySelector('.widget-equation').textContent = titleOf(frame);
        }
        forgetBest();
        if (frameId && points.length < 2) return stop(idle());
        if (!frameId) status.textContent = idle();
        draw();
      };

      const press = () => {
        for (const button of figure.querySelectorAll('[data-preset][aria-pressed]')) button.setAttribute('aria-pressed', button.dataset.preset === source.key);
        for (const button of figure.querySelectorAll('[data-range]')) button.setAttribute('aria-pressed', button.dataset.range === range?.key);
      };
      const shown = () => (frame.rows < frame.all ? `the last ${count(frame.rows)} of ${count(frame.all)} closes of ${frame.label}` : `all ${count(frame.rows)} closes of ${frame.label}`);
      const showSeries = (nextSource, nextRange, lead = '') => {
        const next = loadSeries(nextSource, nextRange);
        if (next.error) {
          if (!frameId) status.textContent = `Could not show ${nextSource.label}: ${next.error}. The path is unchanged.`;
          return false;
        }
        source = nextSource;
        range = nextRange;
        setPath(next.path, next.frame);
        reset();
        stop(`${lead}The path is now ${shown()}, ${dateOf(frame.from)} to ${dateOf(frame.to)}, and the layer is a flat line again. ${idle()}`);
        press();
        return true;
      };

      for (const button of figure.querySelectorAll('[data-preset]')) {
        button.addEventListener('click', () => {
          if (dated) return showSeries(sourceOf(button.dataset.preset), range);
          const next = load(button.dataset.preset);
          setPath(next.path, next.frame);
        });
      }
      for (const button of figure.querySelectorAll('[data-range]')) {
        button.addEventListener('click', () => showSeries(source, rangeOfKey(button.dataset.range)));
      }
      find('clear')?.addEventListener('click', () => setPath(path.map(() => null)));

      const save = (text, type, fileName) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([text], { type }));
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(link.href);
      };

      find('export').addEventListener('click', () => {
        if (!points.length) {
          if (!frameId) status.textContent = 'There is no path to export yet. Draw one first.';
          return;
        }
        if (!dated) {
          save(pathText(path), 'text/tab-separated-values', 'path.tsv');
          if (!frameId) status.textContent = `Exported ${points.length} points as path.tsv: one row per drawn x, as x, a tab, y.`;
          return;
        }
        const rows = new Map();
        for (const { x, y } of points) {
          const date = dateOf(dayAt(frame, x));
          if (!rows.has(date)) rows.set(date, Number(priceAt(frame, y).toFixed(4)));
        }
        save(['Date,Close', ...[...rows].map(([date, close]) => `${date},${close}`)].join('\n') + '\n', 'text/csv', 'prices.csv');
        if (!frameId) status.textContent = `Exported ${rows.size} points as prices.csv: one row per point of the path, as Date, a comma, Close. These are the resampled points, with each date rounded to a whole day, not the closes the path was made from.`;
      });

      const parseFile = (text) => {
        if (!dated) return parsePath(text);
        if (!looksLikeSeries(text)) return parsePath(text, lastX);
        const { series, error } = parseSeries(text);
        return error ? { error } : { imported: { key: null, series, prefix: '', label: 'the imported file', title: 'The imported file', origin: '' } };
      };
      const importFile = async (file) => {
        if (!file) return;
        const tooLarge = file.size > (dated ? seriesFileLimit : fileLimit);
        const { path: next, imported, error } = tooLarge ? { error: 'the file is too large' } : parseFile(await file.text());
        const failure = error ?? (imported ? loadSeries(imported, range).error : null);
        if (failure) {
          status.textContent = `Could not import the file: ${failure}. The path is unchanged. ${texts.fileHint}`;
          return;
        }
        if (imported) {
          showSeries(imported, range, `Imported ${count(imported.series.length)} closes. `);
          return;
        }
        setPath(next);
        if (!frameId) status.textContent = `Imported a path of ${points.length} points. ${idle()}`;
      };
      const fileInput = find('file');
      find('import').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        importFile(fileInput.files[0]);
        fileInput.value = '';
      });
      svg.addEventListener('dragover', (event) => event.preventDefault());
      svg.addEventListener('drop', (event) => {
        event.preventDefault();
        importFile(event.dataTransfer.files[0]);
      });

      for (const key of Object.keys(inputs)) {
        inputs[key].addEventListener('input', () => {
          const text = settings[key].text(chosen(key));
          find(`${key}-value`).textContent = text;
          inputs[key].setAttribute('aria-valuetext', text);
        });
      }
      inputs.neurons.addEventListener('input', () => {
        if (chosen('neurons') === layer.hidden.length) return;
        reset();
        stop(idle());
      });
      partsToggle?.addEventListener('change', () => {
        figure.querySelector('.widget-legend').hidden = !partsToggle.checked;
        drawParts();
      });
      rowsToggle.addEventListener('change', drawTable);
      tbody.addEventListener('pointerover', (event) => {
        const row = event.target.closest('tr');
        if (row && parts) setHot(Number(row.dataset.neuron));
      });
      tbody.addEventListener('pointerleave', () => setHot(null));

      const locate = (event) => {
        const box = svg.getBoundingClientRect();
        const x = g.xAt(((event.clientX - box.left) * g.width) / box.width);
        const y = g.yAt(((event.clientY - box.top) * g.height) / box.height);
        return { x, column: columnOf(x), value: Math.max(-yLimit, Math.min(yLimit, y)) };
      };

      const sketch = (event) => {
        const column = Math.min(lastColumn, locate(event).column);
        const { value } = locate(event);
        const next = [...path];
        const from = lastSketch ?? { column, value };
        const span = Math.abs(column - from.column);
        for (let i = 0; i <= span; i++) {
          const part = span ? i / span : 1;
          next[Math.round(from.column + (column - from.column) * part)] = Number((from.value + (value - from.value) * part).toFixed(2));
        }
        lastSketch = { column, value };
        setPath(next);
      };

      const point = (event) => {
        const { column, value } = locate(event);
        cursor = { column, y: value };
      };

      svg.addEventListener('pointerdown', (event) => {
        if (dated) point(event);
        if (locate(event).x > lastX + columnStep / 2) return drawCursor();
        event.preventDefault();
        if (dated) svg.focus({ preventScroll: true });
        svg.setPointerCapture(event.pointerId);
        lastSketch = null;
        sketch(event);
      });
      svg.addEventListener('pointermove', (event) => {
        if (dated) point(event);
        if (svg.hasPointerCapture(event.pointerId)) sketch(event);
        else drawCursor();
      });
      if (dated) {
        const moves = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10, Home: -columns, End: columns };
        svg.addEventListener('keydown', (event) => {
          if (!Object.hasOwn(moves, event.key)) return;
          event.preventDefault();
          cursor = { column: Math.max(0, Math.min(columns - 1, cursor.column + moves[event.key])), y: null };
          drawCursor();
        });
      }

      for (const input of Object.values(inputs)) input.dispatchEvent(new Event('input'));
      for (const element of figure.querySelectorAll('.widget-presets, .widget-controls, .widget-toggle, .widget-actions')) element.hidden = false;
      status.hidden = false;
      if (dated) {
        figure.classList.add('sized');
        fit();
        new ResizeObserver(() => {
          if (fit()) draw();
        }).observe(svg);
      }
      draw();
    }
  }

  return { html, mount };
}
