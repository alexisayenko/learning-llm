import { num, plane, squareGeo, xLimit, yLimit } from './plane.js';
import { chartGeo, clampWindow, closesIn, coneAt, coneCover, coneMarks, dataEnd, datedAxes, dateOf, dayAt, frameOf, heatMarks, leastSpan, looksLikeSeries, money, parseSeries, priceAt, resample, seriesFileLimit, spreadOf, viewOf, xOfDay, yearsBefore, yearsWindow } from './series.js';

const relu = (sum) => Math.max(0, sum);

export function newLayer(count, from, to) {
  const hidden = [];
  for (let i = 0; i < count; i++) {
    const bend = from + ((to - from) * (i + 0.5)) / count;
    hidden.push({ weight: 1, bias: -bend });
  }
  return { hidden, output: { weights: hidden.map(() => 0), bias: 0 } };
}

export function randomOf(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomLayer(count, from, to, random) {
  const hidden = [];
  for (let i = 0; i < count; i++) {
    const bend = from + (to - from) * random();
    const weight = random() < 0.5 ? -1 : 1;
    hidden.push({ weight, bias: -weight * bend });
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

export function parsePath(text) {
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

function targetPath(g, path, first = 0, last = path.length - 1) {
  let d = '';
  let open = false;
  for (let index = first; index <= last; index++) {
    const y = path[index];
    if (y === null) {
      open = false;
      continue;
    }
    const point = `${g.sx(columnX(index)).toFixed(1)} ${g.sy(y).toFixed(1)}`;
    d += open ? `L${point}` : `M${point}h0`;
    open = true;
  }
  return d;
}

export function divide(path, split) {
  const all = pointsOf(path);
  const edge = columnX(split) + 1e-9;
  return { points: all.filter(({ x }) => x <= edge), held: all.filter(({ x }) => x > edge) };
}

export const errorOf = (value, points) => points.reduce((sum, { x, y }) => sum + (y - value(x)) ** 2, 0) / points.length;

export function lineThrough(points) {
  const meanX = points.reduce((sum, { x }) => sum + x, 0) / points.length;
  const meanY = points.reduce((sum, { y }) => sum + y, 0) / points.length;
  const spread = points.reduce((sum, { x }) => sum + (x - meanX) ** 2, 0);
  const slope = spread > 0 ? points.reduce((sum, { x, y }) => sum + (x - meanX) * (y - meanY), 0) / spread : 0;
  return (x) => meanY + slope * (x - meanX);
}

function fanXs(from) {
  const xs = [from];
  for (let x = Math.floor(from / columnStep + 1 + 1e-9) * columnStep; x <= xLimit + 1e-9; x += columnStep) xs.push(x);
  return xs;
}

function splitMarks(g, x) {
  const at = g.sx(x);
  const right = (at + 6).toFixed(1);
  return `<path class="split-edge" d="M${at.toFixed(1)} ${g.top}V${g.bottom}"/>
<text class="tick split-label" x="${(at - 6).toFixed(1)}" y="${g.bottom - 8}" text-anchor="end">trained on</text>
<text class="tick split-label" y="${g.bottom - 34}"><tspan x="${right}">held out —</tspan><tspan x="${right}" dy="13">never shown</tspan><tspan x="${right}" dy="13">to the layer</tspan></text>`;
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

export const newRun = (layer) => ({ layer, best: copyOf(layer), before: copyOf(layer), epoch: 0, bestLoss: Infinity, bestAt: 0 });

export function trainOne(run, points, { rate, epochs, tolerance, early }) {
  copyInto(run.before, run.layer);
  trainEpoch(run.layer, points, rate);
  run.epoch++;
  const now = loss(run.layer, points);
  if (!(now < lossLimit)) {
    copyInto(run.layer, run.before);
    return 'diverged';
  }
  if (now < run.bestLoss) {
    run.bestLoss = now;
    run.bestAt = run.epoch;
    copyInto(run.best, run.layer);
  }
  if (now < tolerance) return 'tolerance';
  if (early && run.epoch - run.bestAt >= patience) return 'early';
  return run.epoch >= epochs ? 'epochs' : null;
}

function trained(path, neurons, epochs, rate) {
  const points = pointsOf(path);
  const run = newRun(newLayer(neurons, ...rangeOf(points)));
  while (!trainOne(run, points, { rate, epochs, tolerance: 0, early: false }));
  return { layer: run.best, bestLoss: run.bestLoss, bestAt: run.bestAt };
}

const ensembleRuns = [10, 20, 40, 80];
const ensembleStart = 40;
const seedLimit = 999999;
const ensembleInterval = 250;
const labelRoom = 130;
const settleDelay = 350;
const minSplit = 11;

function quantile(sorted, share) {
  const at = (sorted.length - 1) * share;
  const low = Math.floor(at);
  return sorted[low] + (sorted[Math.min(sorted.length - 1, low + 1)] - sorted[low]) * (at - low);
}

export function ensembleAt(members, x) {
  const ys = members.map(({ layer }) => predict(layer, x)).sort((a, b) => a - b);
  return { low: ys[0], high: ys.at(-1), p10: quantile(ys, 0.1), median: quantile(ys, 0.5), p90: quantile(ys, 0.9) };
}

function ensembleMarks(g, members, maskId, from) {
  if (!members.length) return '';
  const heat = members.length < 2 ? '' : heatMarks({
    id: maskId,
    kind: 'ensemble-heat',
    geo: g,
    cell: 3,
    start: from,
    share: (x, rows, edgeAt) => {
      const at = members.map(({ layer }) => g.sy(visible(predict(layer, x))));
      const mean = at.reduce((sum, py) => sum + py, 0) / at.length;
      const deviation = Math.sqrt(at.reduce((sum, py) => sum + (py - mean) ** 2, 0) / at.length);
      const tall = edgeAt(1) - edgeAt(0);
      const blur = Math.max(1.5 * tall, 0.9 * deviation * at.length ** -0.2);
      const shares = new Array(rows).fill(0);
      for (const py of at) {
        const first = Math.max(0, Math.floor((py - 3 * blur - edgeAt(0)) / tall));
        const last = Math.min(rows - 1, Math.ceil((py + 3 * blur - edgeAt(0)) / tall));
        for (let row = first; row <= last; row++) shares[row] += Math.exp(-0.5 * ((edgeAt(row + 0.5) - py) / blur) ** 2) / blur;
      }
      return shares;
    },
  });
  const lines = members.map(({ layer }) => `<path class="member" d="${layerPath(g, layer)}"/>`).join('');
  const bandXs = fanXs(from);
  const stats = bandXs.map((x) => ensembleAt(members, x));
  const pxOf = (key, index) => g.sy(visible(stats[index][key]));
  const edge = (key) => `<path class="ensemble-${key === 'median' ? 'median' : 'edge'}" d="${bandXs.map((x, index) => `${index ? 'L' : 'M'}${g.sx(x).toFixed(1)} ${pxOf(key, index).toFixed(1)}`).join('')}"/>`;
  const labelAt = Math.round((bandXs.length - 1) * 0.6);
  const label = (key, text, shift) => {
    const y = pxOf(key, labelAt) + shift;
    return g.right - g.sx(from) < labelRoom || y < g.top + 10 || y > g.bottom - 3 ? '' : `<text class="tick ensemble-label" x="${g.sx(bandXs[labelAt]).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle">${text}</text>`;
  };
  const marks = members.length < 3 ? '' : `${edge('p10')}${edge('p90')}${edge('median')}${label('p90', '90% of runs', -5)}${label('median', 'median run', -5)}${label('p10', '10% of runs', 13)}`;
  return `${heat}\n<g class="members">${lines}</g>\n${marks}`;
}

export function loadSeries(source, window = null, scale = null) {
  const all = source.series;
  const series = closesIn(all, window);
  const fitted = frameOf(series, source.prefix);
  if (!fitted) return { error: 'its prices do not fit the plane' };
  const base = scale ? { ...fitted, ...(window ?? {}), mid: scale.mid, step: scale.step, digits: scale.digits } : fitted;
  const path = resample(all, base, columnX, columns);
  const ys = path.filter((y) => y !== null);
  const until = dayAt(base, xLimit);
  const shown = all.filter(({ day }) => day >= base.from && day <= until);
  const { label, title, origin } = source;
  const view = scale ? scale.view : viewOf(Math.min(...ys), Math.max(...ys));
  return { frame: { ...base, view, label, title, origin, all: all.length, last: all.at(-1).day, later: shown.length - series.length, series: shown, spread: spreadOf(shown, base.to) }, path };
}

const countsText = (neurons, points) => `${count(3 * neurons + 1)} numbers and ${count(neurons)} ${neurons === 1 ? 'bend' : 'bends'} for ${count(points)} ${points === 1 ? 'point' : 'points'} of the path.`;
const memorises = (neurons, points) => points >= 2 && neurons + 2 >= points;

export function layerFigure({ name, presets = {}, datasets = {}, ranges = [], start, startRange, defaults, parts = true, equation = true, texts }) {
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
  const windowOf = (source, key, to = source.series.at(-1).day) => yearsWindow(source.series, rangeOfKey(key)?.years ?? 0, to, dataColumns);
  const load = (key) => (dated ? loadSeries(sourceOf(key), windowOf(sourceOf(key), startRange)) : { frame: null, path: shapePath(presets[key]) });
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
  const lineOf = (g, layer, to = lastX) => layerPath(g, layer, -xLimit, to);
  const unitsNote = (frame) => `Inside the layer the numbers are plane units, not dates and prices: x = −${xLimit} is ${dateOf(frame.from)} and x = ${dataEnd} is ${dateOf(frame.to)}; y = 0 is ${money(frame, frame.mid)} and one unit of y is ${money(frame, frame.step)}.`;
  const frameNote = (frame) => {
    if (frame.hand) return `The path is drawn by hand on the dates and prices of ${frame.label}, ${dateOf(frame.from)} to ${dateOf(frame.to)}; it is not the closes of anything. It has one point per column of the plane, ${dataColumns} at most. ${unitsNote(frame)}`;
    const days = (frame.to - frame.from) / (dataColumns - 1);
    const per = frame.rows / dataColumns;
    const cut = `${frame.rows < frame.all ? `${count(frame.rows)} of ${count(frame.all)} closes` : `all ${count(frame.rows)} closes`}${frame.later ? `, and after them ${count(frame.later)} later closes that the layer is never shown` : ''}`;
    const dropped = per > 1.05 ? `about ${num(per, 1)} closes for each point. The closes between two points are left out, not averaged, so the peaks and dips between them are lost` : 'about as many points as closes';
    return `Dates and prices are those of ${frame.label}${frame.origin ? `, source: ${frame.origin}` : ''}: ${cut}, ${dateOf(frame.from)} to ${dateOf(frame.to)}, lowest ${money(frame, frame.low)}, highest ${money(frame, frame.high)}. The path is ${dataColumns} points resampled from them, one point per about ${num(days, 1)} days, each read off the straight line between the two nearest closes — ${dropped}. ${unitsNote(frame)}`;
  };
  const titleOf = (frame) => `${frame.hand ? `Free draw on the axes of ${frame.label}` : `${frame.title} · daily closes`}, ${dateOf(frame.from)} to ${dateOf(frame.to)}`;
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
  const coneOf = (g, frame) => (frame.spread ? coneMarks(frame, g, id('cone-mask')) : '');
  const wasText = (frame, path, column) => (path[column] === null ? '' : ` The price there was ${money(frame, priceAt(frame, path[column]))}.`);
  const coneText = (frame, layer, path, column, edge) => {
    if (frame.hand) return 'No cone: the path is drawn by hand, so there are no daily moves to build it from.';
    if (!frame.spread) return 'No cone: the closes are too few or do not move.';
    const x = columnX(column);
    const daily = `one day's move has a standard deviation of ${num(100 * frame.spread.sigma, 2)}% in the ${count(frame.spread.closes)} closes it is measured on`;
    if (x <= edge + 1e-9) return `The cone: ${daily}. Move the pointer past the end of the training data to read its ranges at a date.`;
    const { days, steps, ranges } = coneAt(frame, x);
    const range = (share) => {
      const { low, high } = ranges.find((item) => item.share === share);
      return `${share}% ${money(frame, low)} to ${money(frame, high)}`;
    };
    return `The cone at ${dateOf(dayAt(frame, x))}, ${Math.round(days)} calendar days or about ${Math.round(steps)} trading days after the last training close of ${money(frame, frame.spread.last)}: ${range(50)}, ${range(80)}, ${range(95)}. The layer's dashed line says ${money(frame, priceAt(frame, predict(layer, x)))}, one number with no spread.${wasText(frame, path, column)}`;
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
      dated ? `<button type="button" id="${id('draw')}" aria-pressed="false">Free draw</button>` : '',
      `<button type="button" id="${id('clear')}">Clear</button>`,
      `<button type="button" id="${id('export')}" aria-label="Export the path as a file">Export</button>`,
      `<button type="button" id="${id('import')}" aria-label="Import a path from a file">Import</button>`,
    ].filter(Boolean);
    const pathButtons = `${ranges.length ? `<div class="widget-presets widget-ranges" role="group" aria-label="Range of dates" hidden>
<span>range</span>
${ranges.map(({ key, label, hint }) => `<button type="button" data-range="${key}" aria-pressed="${key === startRange}" aria-label="${hint}">${label}</button>`).join('\n')}
<span id="${id('hint')}">wheel: zoom · drag: pan</span>
</div>
` : ''}<div class="widget-presets" role="group" aria-label="Path" hidden>
${buttons.join('\n')}
<input type="file" id="${id('file')}" accept="${dated ? '.csv,text/csv' : '.tsv,.txt,text/tab-separated-values,text/plain'}" aria-label="A path file to import" hidden>
</div>
`;
    return `<p class="widget-equation">${equation ? `<code>${formula(neurons)}</code>` : titleOf(frame)}</p>
<div class="widget-plot">${plane({
      id: id('plot-area'),
      attrs: `class="draw" role="img"${dated ? ' tabindex="0"' : ''} aria-label="${texts.plotLabel}"`,
      axes: dated ? datedAxes(frame, g) : null,
      geo: g,
      content: `<g class="parts">${partPaths(g, layer, false, null)}</g>${dated ? `\n<g class="cone-marks">${coneOf(g, frame)}</g>\n<g class="ensemble-marks"></g>\n<path class="held" d=""/>\n<g class="split-marks"></g>` : ''}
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
<p class="widget-frame cone-legend" aria-hidden="true">the amber shading of the cone: more likely <span></span> less likely</p>
<p class="widget-frame widget-cone" id="${id('cone')}">${coneText(frame, layer, path, lastColumn, dataEnd)}</p>
<p class="widget-frame cone-legend ensemble-legend" aria-hidden="true" hidden>the purple lines are the runs of the ensemble; their shading past the training data: more runs <span></span> fewer runs</p>
<p class="widget-frame widget-ensemble-text" id="${id('ensemble')}" hidden></p>
<p class="widget-frame" id="${id('frame')}">${frameNote(frame)}</p>
<details class="widget-details widget-backtest" hidden><summary>Backtest: hold prices back and test the layer on them</summary>
<div class="widget-slider">
<label for="${id('split')}">train until = <output id="${id('split-value')}" for="${id('split')}"></output></label>
<input type="range" id="${id('split')}" min="${minSplit}" max="${lastColumn}" step="1" value="${lastColumn}">
</div>
<div class="widget-presets" role="group" aria-label="What to hold out" hidden>
<button type="button" data-hold="none" aria-pressed="true">All of the window</button>
<button type="button" data-hold="quarter" aria-pressed="false">Hold out the last 25%</button>
<button type="button" data-hold="year" aria-pressed="false">Hold out the last year</button>
</div>
<div class="widget-frame backtest-text" id="${id('backtest')}"></div>
</details>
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
${dated ? `<div class="widget-presets widget-ensemble" role="group" aria-label="Ensemble" hidden>
<button type="button" id="${id('ensemble-train')}">Train ensemble</button>
<button type="button" id="${id('ensemble-new')}" aria-label="Pick a new seed and train the ensemble">New seed</button>
<button type="button" id="${id('ensemble-clear')}" disabled>Clear ensemble</button>
<label for="${id('ensemble-runs')}">runs <select id="${id('ensemble-runs')}">${ensembleRuns.map((runs) => `<option${runs === ensembleStart ? ' selected' : ''}>${runs}</option>`).join('')}</select></label>
<label for="${id('ensemble-seed')}">seed <input type="number" id="${id('ensemble-seed')}" min="1" max="${seedLimit}" step="1" value="1" inputmode="numeric"></label>
</div>` : ''}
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
      let shownWindow = dated ? windowOf(source, startRange) : null;
      let split = lastColumn;
      let { points, held } = divide(path, split);
      let gesture = null;
      let drag = null;
      const edgeX = () => columnX(split);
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
      let ensemble = null;
      let ensembleFrame = 0;
      const ensembleInputs = dated ? ['ensemble-train', 'ensemble-new', 'ensemble-clear', 'ensemble-runs', 'ensemble-seed'].map(find) : [];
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
        const cone = coneText(frame, layer, path, cursor.column, edgeX());
        if (find('cone').textContent !== cone) find('cone').textContent = cone;
        const fan = ensembleText();
        if (find('ensemble').textContent !== fan) find('ensemble').textContent = fan;
      };

      const priceOf = (y) => money(frame, priceAt(frame, y));
      const lossesOf = (members) => {
        const losses = members.map((member) => member.loss).sort((a, b) => a - b);
        return `loss ${lossText(losses[0])} to ${lossText(losses.at(-1))}, typical error ${offBy(frame, losses[0], points)} to ${offBy(frame, losses.at(-1), points)}`;
      };
      const settingsOf = ({ neurons, rules, seed }) => `${neurons} neurons, ${count(rules.epochs)} epochs, learning rate ${rateText(rules.rate)}, seed ${seed}`;
      const droppedText = ({ dropped }) => (dropped ? ` ${dropped} ${dropped === 1 ? 'run was' : 'runs were'} dropped and not drawn: the loss grew past ${count(lossLimit)}.` : '');
      const ensembleText = () => {
        const members = ensemble?.members ?? [];
        if (!members.length) return `No ensemble yet. “Train ensemble” trains the layer ${find('ensemble-runs').value} times with the settings below, each time from another random start, and draws every run.`;
        const x = columnX(cursor.column);
        const date = dateOf(dayAt(frame, x));
        const { low, high, p10, median, p90 } = ensembleAt(members, x);
        const apart = money(frame, (high - low) * frame.step);
        const lead = `The ensemble: ${members.length} ${members.length === 1 ? 'run' : 'runs'}, ${settingsOf(ensemble)}; ${lossesOf(members)}.${droppedText(ensemble)}`;
        if (x <= edgeX() + 1e-9) return `${lead} At ${date}, inside the training data, the runs lie between ${priceOf(low)} and ${priceOf(high)}, ${apart} apart. Move the pointer past the end of the training data to see them disagree.`;
        return `${lead} At ${date}, ${Math.round(dayAt(frame, x) - dayAt(frame, edgeX()))} calendar days after the end of the training data, the runs say ${priceOf(low)} to ${priceOf(high)}, ${apart} apart: median ${priceOf(median)}, 10–90% ${priceOf(p10)} to ${priceOf(p90)}. The single run's dashed line says ${priceOf(predict(layer, x))}.${wasText(frame, path, cursor.column)} The spread is chance in the start, not a probability of prices.`;
      };
      const drawEnsemble = () => {
        if (!dated) return;
        const members = ensemble?.members ?? [];
        figure.querySelector('.ensemble-marks').innerHTML = ensembleMarks(g, members, id('ensemble-mask'), edgeX());
        figure.querySelector('.ensemble-legend').hidden = members.length < 2;
      };

      const backtestHtml = () => {
        if (points.length < 2) return '';
        if (!held.length) return '<p>Nothing is held out: every price on the chart is training data. Move “train until” to the left, or pan the chart back in time, so that known prices follow the training part.</p>';
        const price = (value, on) => offBy(frame, errorOf(value, on), on);
        const row = (name, value, trained = true) => `<tr><th scope="row">${name}</th><td>${trained ? price(value, points) : '—'}</td><td>${price(value, held)}</td></tr>`;
        const members = ensemble?.members ?? [];
        const last = points.at(-1).y;
        const fan = members.length ? row(`the median of the ${members.length} runs of the ensemble`, (x) => ensembleAt(members, x).median) : '<tr><th scope="row">the median of the ensemble</th><td colspan="2">not trained yet: press Train ensemble</td></tr>';
        const cover = frame.spread ? coneCover(frame) : { closes: 0 };
        const inside = ({ share, count: hits }) => `${count(hits)} (${num((100 * hits) / cover.closes, 0)}%) fell inside its ${share}% range`;
        const cone = cover.closes ? `<p>The cone is built from the daily moves of the ${count(frame.spread.closes)} training closes only. Of the ${count(cover.closes)} held-out closes on the chart, ${cover.inside.map(inside).reverse().join(', ')}. A cone that is about right holds about 50%, 80% and 95% of them; these closes are one path, not independent draws, so the count is rough.</p>` : '';
        return `<p>Trained on the ${count(points.length)} points up to ${dateOf(dayAt(frame, edgeX()))}. The ${count(held.length)} points after it, up to ${dateOf(dayAt(frame, held.at(-1).x))}, are held out: they never enter the loss, the stop rules or the ensemble. Typical error, as everywhere on this page:</p>
<table><thead><tr><th scope="col"></th><th scope="col">on the training part</th><th scope="col">on the held-out part</th></tr></thead><tbody>
${row(`the single run, after ${count(epoch)} epochs`, (x) => predict(layer, x))}
${fan}
${row(`no change from the last training price, ${priceOf(last)}`, () => last, false)}
${row('a straight line through the training part', lineThrough(points))}
</tbody></table>${cone}`;
      };

      const idle = () => (points.length < 2 ? texts.empty : 'Press Train to fit the layer to the path.');

      const draw = () => {
        if (equation) figure.querySelector('.widget-equation code').textContent = formula(layer.hidden.length);
        figure.querySelector('.target').setAttribute('d', targetPath(g, path, 0, split));
        figure.querySelector('.line').setAttribute('d', lineOf(g, layer, edgeX()));
        if (dated) {
          figure.querySelector('.held').setAttribute('d', targetPath(g, path, split));
          figure.querySelector('.extension').setAttribute('d', layerPath(g, layer, edgeX(), xLimit));
          const backtest = backtestHtml();
          if (find('backtest').innerHTML !== backtest) find('backtest').innerHTML = backtest;
        }
        const current = points.length ? loss(layer, points) : NaN;
        figure.querySelector('.best-line').setAttribute('d', bestLoss < current ? lineOf(g, best, edgeX()) : '');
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

      const lockEnsemble = (locked) => {
        for (const input of ensembleInputs) input.disabled = locked;
        if (dated && !locked) find('ensemble-clear').disabled = !ensemble;
      };

      const setBusy = (busy) => {
        trainButton.textContent = busy ? 'Stop' : 'Train';
        for (const input of Object.values(inputs)) input.disabled = busy;
        lockEnsemble(busy);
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

      const rulesNow = () => ({ rate: chosen('rate'), epochs: chosen('epochs'), tolerance: chosen('tolerance'), early: earlyToggle.checked });

      const step = () => {
        const rules = rulesNow();
        const { epochs, rate: learningRate, tolerance } = rules;
        const run = { layer, best, before, epoch, bestLoss, bestAt };
        const started = performance.now();
        for (let i = 0; i < Math.floor(batch) && performance.now() - started < frameBudget; i++) {
          const reason = trainOne(run, points, rules);
          ({ epoch, bestLoss, bestAt } = run);
          if (reason === 'diverged') {
            return stop(`Stopped at epoch ${count(epoch)} of ${count(epochs)}: the learning rate ${rateText(learningRate)} is too large for this path and ${layer.hidden.length} neurons. Every step jumped further past the target, and the loss grew past ${count(lossLimit)}. Try a smaller rate, or fewer neurons.`);
          }
          if (reason === 'tolerance') {
            return finish(`Stopped at epoch ${count(epoch)} of ${count(epochs)}: the loss fell below the tolerance ${small(tolerance)}.`, 'Press Train to start again.');
          }
          if (reason === 'early') {
            return finish(`Early stopping at epoch ${count(epoch)} of ${count(epochs)}: no improvement for ${count(patience)} epochs; best loss ${lossText(bestLoss)} at epoch ${count(bestAt)}.`, 'More neurons may bring it closer.');
          }
          if (reason === 'epochs') {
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

      const setEnsembleBusy = (busy) => {
        for (const input of [trainButton, find('reset'), earlyToggle, keepToggle, ...Object.values(inputs)]) input.disabled = busy;
        lockEnsemble(busy);
        find('ensemble-train').disabled = false;
        find('ensemble-train').textContent = busy ? 'Stop' : 'Train ensemble';
      };

      const fitView = () => {
        const home = frame.home ?? frame.view;
        let { low, high } = home;
        for (const x of ensemble ? fanXs(edgeX()) : []) {
          const at = ensembleAt(ensemble.members, x);
          low = Math.min(low, Math.floor(at.low) - 1);
          high = Math.max(high, Math.ceil(at.high) + 1);
        }
        const room = home.high - home.low;
        low = Math.max(low, home.low - room);
        high = Math.min(high, home.high + room);
        if (low === frame.view.low && high === frame.view.high) return;
        frame = { ...frame, home, view: { low, high } };
        fit();
        draw();
      };

      const endEnsemble = (lead) => {
        cancelAnimationFrame(ensembleFrame);
        ensembleFrame = 0;
        const { members, asked, started } = ensemble;
        const summary = `${lead} ${members.length} of ${asked} runs are drawn, ${settingsOf(ensemble)}, ${num((performance.now() - started) / 1000, 1)} s.${droppedText(ensemble)}`;
        if (!members.length) ensemble = null;
        setEnsembleBusy(false);
        fitView();
        drawEnsemble();
        draw();
        if (!members.length) {
          status.textContent = `${summary} There is no ensemble to draw.`;
          return;
        }
        const { low, high, p10, median, p90 } = ensembleAt(members, xLimit);
        status.textContent = `${summary} The runs fit the past with ${lossesOf(members)}. At the far edge of the band, ${dateOf(dayAt(frame, xLimit))}, they say ${priceOf(low)} to ${priceOf(high)}, ${money(frame, (high - low) * frame.step)} apart: median ${priceOf(median)}, 10–90% ${priceOf(p10)} to ${priceOf(p90)}. That spread is chance in the start, not a probability of prices.`;
      };

      const dropEnsemble = () => {
        if (!ensemble) return;
        const running = ensembleFrame !== 0;
        cancelAnimationFrame(ensembleFrame);
        ensembleFrame = 0;
        ensemble = null;
        if (running) setEnsembleBusy(false);
        else if (!frameId) lockEnsemble(false);
        fitView();
        drawEnsemble();
      };

      const ensembleStep = () => {
        const { members, asked, rules, neurons, random } = ensemble;
        const started = performance.now();
        while (performance.now() - started < frameBudget) {
          if (!ensemble.run) {
            if (members.length + ensemble.dropped >= asked) break;
            ensemble.run = newRun(randomLayer(neurons, ...rangeOf(points), random));
          }
          const { run } = ensemble;
          const reason = trainOne(run, points, rules);
          if (!reason) continue;
          ensemble.run = null;
          if (reason === 'diverged') {
            ensemble.dropped++;
            continue;
          }
          const kept = rules.keep && run.bestLoss < loss(run.layer, points) ? run.best : run.layer;
          members.push({ layer: kept, loss: loss(kept, points) });
        }
        if (members.length > ensemble.drawn && started - ensemble.drawnAt > ensembleInterval) {
          ensemble.drawn = members.length;
          ensemble.drawnAt = started;
          drawEnsemble();
          drawCursor();
        }
        const done = members.length + ensemble.dropped;
        if (done >= asked) return endEnsemble('The ensemble is trained.');
        status.textContent = `Training the ensemble: run ${done + 1} of ${asked}, epoch ${count(ensemble.run?.epoch ?? 0)} of ${count(rules.epochs)}…`;
        ensembleFrame = requestAnimationFrame(ensembleStep);
      };

      const seedOf = () => {
        const input = find('ensemble-seed');
        const seed = Math.max(1, Math.min(seedLimit, Math.round(Number(input.value)) || 1));
        input.value = seed;
        return seed;
      };

      const startEnsemble = () => {
        if (points.length < 2) {
          status.textContent = idle();
          return;
        }
        const seed = seedOf();
        ensemble = { members: [], dropped: 0, asked: Number(find('ensemble-runs').value), seed, neurons: chosen('neurons'), rules: { ...rulesNow(), keep: keepToggle.checked }, random: randomOf(seed), run: null, started: performance.now(), drawn: 0, drawnAt: 0 };
        setEnsembleBusy(true);
        drawEnsemble();
        drawCursor();
        status.textContent = 'Training the ensemble…';
        ensembleFrame = requestAnimationFrame(ensembleStep);
      };

      if (dated) {
        find('ensemble-train').addEventListener('click', () => {
          if (ensembleFrame) return endEnsemble('Stopped by hand.');
          startEnsemble();
        });
        find('ensemble-new').addEventListener('click', () => {
          find('ensemble-seed').value = 1 + Math.floor(Math.random() * seedLimit);
          startEnsemble();
        });
        find('ensemble-clear').addEventListener('click', () => {
          dropEnsemble();
          drawCursor();
          if (!frameId) status.textContent = `The ensemble is cleared. ${idle()}`;
        });
        find('ensemble-runs').addEventListener('change', drawCursor);
      }

      const fit = () => {
        const box = svg.getBoundingClientRect();
        if (!box.width || !box.height) return false;
        g = geoOf(frame, Math.round(box.width), Math.round(box.height));
        svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
        const clip = svg.querySelector('clipPath rect');
        for (const [key, value] of Object.entries({ x: g.left, y: g.top, width: g.right - g.left, height: g.bottom - g.top })) clip.setAttribute(key, value);
        figure.querySelector('.axes').innerHTML = datedAxes(frame, g);
        figure.querySelector('.cone-marks').innerHTML = gesture ? '' : coneOf(g, frame);
        figure.querySelector('.split-marks').innerHTML = held.length && !gesture ? splitMarks(g, edgeX()) : '';
        drawEnsemble();
        return true;
      };

      const spreadTo = (next) => ({ ...next, spread: spreadOf(next.series, split === lastColumn ? next.to : dayAt(next, edgeX())) });
      const holdTargets = () => ({ none: lastColumn, quarter: Math.round(lastColumn * 0.75), year: columnOf(xOfDay(frame, yearsBefore(frame.to, 1))) });
      const showSplit = () => {
        find('split').value = split;
        const date = dateOf(dayAt(frame, edgeX()));
        find('split-value').textContent = split === lastColumn ? `${date}, the end of the window` : date;
        const targets = holdTargets();
        for (const button of figure.querySelectorAll('[data-hold]')) {
          const target = targets[button.dataset.hold];
          button.disabled = target < minSplit;
          button.setAttribute('aria-pressed', target === split);
        }
      };

      const setPath = (next, nextFrame = frame) => {
        const same = nextFrame === frame;
        path = next;
        ({ points, held } = divide(path, split));
        dropEnsemble();
        if (dated && !same) {
          frame = spreadTo(nextFrame);
          fit();
          find('frame').textContent = frameNote(frame);
          if (!equation) figure.querySelector('.widget-equation').textContent = titleOf(frame);
          showSplit();
        }
        forgetBest();
        if (frameId && points.length < 2) return stop(idle());
        if (!frameId) status.textContent = idle();
        draw();
      };

      const lastDay = () => source.series.at(-1).day;
      const whole = () => ({ from: source.series[0].day, to: lastDay() });
      const sameWindow = (a, b) => (a === null || b === null ? a === b : Math.abs(a.from - b.from) < 1.5 && Math.abs(a.to - b.to) < 1.5);
      const press = () => {
        const pressed = ranges.find(({ years }) => (years ? shownWindow !== null && sameWindow(yearsWindow(source.series, years, shownWindow.to, dataColumns), shownWindow) : shownWindow === null));
        const hand = Boolean(frame.hand);
        for (const button of figure.querySelectorAll('[data-preset][aria-pressed]')) button.setAttribute('aria-pressed', !hand && button.dataset.preset === source.key);
        find('draw').setAttribute('aria-pressed', hand);
        for (const button of figure.querySelectorAll('[data-range]')) button.setAttribute('aria-pressed', button.dataset.range === pressed?.key);
        svg.classList.toggle('pannable', !hand && shownWindow !== null);
        svg.classList.toggle('drawing', hand);
        figure.querySelector('.cone-legend:not(.ensemble-legend)').hidden = hand;
        if (hand) find('hint').textContent = 'drag: draw · pan and zoom are off';
        else find('hint').textContent = shownWindow ? 'wheel: zoom · drag: pan' : 'wheel: zoom · every close is shown, so there is nothing to pan';
      };
      const shown = () => (frame.rows < frame.all ? `${count(frame.rows)} of ${count(frame.all)} closes of ${frame.label}` : `all ${count(frame.rows)} closes of ${frame.label}`);
      const showSeries = (nextSource, nextWindow, lead = '') => {
        const next = loadSeries(nextSource, nextWindow);
        if (next.error) {
          if (!frameId) status.textContent = `Could not show ${nextSource.label}: ${next.error}. The path is unchanged.`;
          return false;
        }
        source = nextSource;
        shownWindow = nextWindow;
        setPath(next.path, next.frame);
        reset();
        stop(`${lead}The chart now shows ${shown()}, ${dateOf(frame.from)} to ${dateOf(frame.to)}${frame.later ? `, and after them ${count(frame.later)} later closes, held out` : ''}. The layer is a flat line again. ${idle()}`);
        press();
        return true;
      };
      const windowIn = (series) => (shownWindow ? clampWindow(series, series.at(-1).day - (shownWindow.to - shownWindow.from), Math.min(shownWindow.to, series.at(-1).day), dataColumns) : null);

      const setSplit = (column) => {
        split = column;
        ({ points, held } = divide(path, split));
        dropEnsemble();
        frame = spreadTo(frame);
        fit();
        reset();
        showSplit();
        stop(`${held.length ? `The layer now trains on the ${count(points.length)} points up to ${dateOf(dayAt(frame, edgeX()))}; the ${count(held.length)} points after it are held out.` : 'Nothing is held out now.'} The layer is a flat line again. ${idle()}`);
      };

      const shownNow = () => (gesture ? gesture.window : shownWindow) ?? whole();
      const daysPerPixel = () => {
        const { from, to } = shownNow();
        return ((to - from) * g.width) / ((g.sx(dataEnd) - g.sx(-xLimit)) * svg.getBoundingClientRect().width);
      };
      const preview = (from, to) => {
        if (!gesture) {
          if (frameId) stop('Training stopped: the chart is being moved.');
          dropEnsemble();
          const { mid, step, digits, view } = frame;
          gesture = { scale: { mid, step, digits, view }, window: shownWindow, timer: 0 };
          figure.classList.add('panning');
        }
        gesture.window = clampWindow(source.series, from, to, dataColumns);
        const next = loadSeries(source, gesture.window, gesture.scale);
        if (next.error) return;
        ({ frame, path } = next);
        ({ points, held } = divide(path, split));
        fit();
        figure.querySelector('.target').setAttribute('d', targetPath(g, path));
        figure.querySelector('.held').setAttribute('d', '');
        figure.querySelector('.widget-equation').textContent = titleOf(frame);
      };
      const settle = () => {
        clearTimeout(gesture.timer);
        const next = gesture.window;
        gesture = null;
        figure.classList.remove('panning');
        showSeries(source, next);
      };
      const settleSoon = () => {
        if (!gesture) return;
        clearTimeout(gesture.timer);
        gesture.timer = setTimeout(settle, settleDelay);
      };
      const pannable = () => (gesture ? gesture.window : shownWindow) !== null;
      const pan = (days) => {
        if (!pannable()) {
          if (!frameId && !ensembleFrame && !gesture) status.textContent = 'Every close is on the chart, so there is nothing to pan. Zoom in first: wheel up, or 1Y, 3Y, 5Y.';
          return;
        }
        const { from, to } = shownNow();
        preview(from + days, to + days);
      };
      const zoom = (factor, x) => {
        const { from, to } = shownNow();
        const full = whole();
        const span = Math.max(Math.min(leastSpan(source.series, dataColumns), full.to - full.from), Math.min(full.to - full.from, (to - from) * factor));
        const share = (x + xLimit) / (dataEnd + xLimit);
        const start = from + share * (to - from - span);
        preview(start, start + span);
      };

      for (const button of figure.querySelectorAll('[data-preset]')) {
        button.addEventListener('click', () => {
          if (dated) {
            const chosenSource = sourceOf(button.dataset.preset);
            return showSeries(chosenSource, frame.hand && chosenSource === source ? shownWindow : windowIn(chosenSource.series));
          }
          const next = load(button.dataset.preset);
          setPath(next.path, next.frame);
        });
      }
      for (const button of figure.querySelectorAll('[data-range]')) {
        button.addEventListener('click', () => showSeries(source, windowOf(source, button.dataset.range, shownWindow?.to ?? lastDay())));
      }
      if (dated) {
        find('split').addEventListener('input', () => setSplit(Number(find('split').value)));
        for (const button of figure.querySelectorAll('[data-hold]')) button.addEventListener('click', () => setSplit(holdTargets()[button.dataset.hold]));
      }
      const startDrawing = () => {
        if (gesture) settle();
        if (frame.hand) return;
        dropEnsemble();
        setPath(path.map((y, column) => (column > lastColumn ? null : y)), { ...frame, series: [], later: 0, last: frame.to, hand: true });
        press();
      };
      find('draw')?.addEventListener('click', () => {
        if (frame.hand) return showSeries(source, shownWindow);
        startDrawing();
        if (!frameId) status.textContent = `Free draw: drag on the plot to draw over the path, or press Clear to start from nothing. Then press Train. Press ${source.label} or Free draw again to bring the prices back.`;
      });
      find('clear').addEventListener('click', () => {
        if (dated) startDrawing();
        setPath(path.map(() => null));
      });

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
        for (const { x, y } of pointsOf(path)) {
          const date = dateOf(dayAt(frame, x));
          if (!rows.has(date)) rows.set(date, Number(priceAt(frame, y).toFixed(4)));
        }
        save(['Date,Close', ...[...rows].map(([date, close]) => `${date},${close}`)].join('\n') + '\n', 'text/csv', 'prices.csv');
        if (!frameId) status.textContent = `Exported ${rows.size} points as prices.csv: one row per point of the path, as Date, a comma, Close. These are the resampled points, with each date rounded to a whole day, not the closes the path was made from.`;
      });

      const parseFile = (text) => {
        if (!dated) return parsePath(text);
        if (!looksLikeSeries(text)) return { error: 'it is not a comma-separated price file' };
        const { series, error } = parseSeries(text);
        return error ? { error } : { imported: { key: null, series, prefix: '', label: 'the imported file', title: 'The imported file', origin: '' } };
      };
      const importFile = async (file) => {
        if (!file) return;
        const tooLarge = file.size > (dated ? seriesFileLimit : fileLimit);
        const { path: next, imported, error } = tooLarge ? { error: 'the file is too large' } : parseFile(await file.text());
        const failure = error ?? (imported ? loadSeries(imported, windowIn(imported.series)).error : null);
        if (failure) {
          status.textContent = `Could not import the file: ${failure}. The path is unchanged. ${texts.fileHint}`;
          return;
        }
        if (imported) {
          showSeries(imported, windowIn(imported.series), `Imported ${count(imported.series.length)} closes. `);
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
        const px = ((event.clientX - box.left) * g.width) / box.width;
        const py = ((event.clientY - box.top) * g.height) / box.height;
        const inside = px >= g.left && px <= g.right && py >= g.top && py <= g.bottom;
        return { x: g.xAt(px), column: columnOf(g.xAt(px)), value: dated ? g.yAt(py) : Math.max(-yLimit, Math.min(yLimit, g.yAt(py))), inside };
      };

      const sketch = (event) => {
        const column = Math.min(lastColumn, locate(event).column);
        let { value } = locate(event);
        if (dated) value = Math.max(frame.view.low, Math.min(frame.view.high, value));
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

      const startStroke = (event) => {
        event.preventDefault();
        svg.setPointerCapture(event.pointerId);
        lastSketch = null;
        sketch(event);
      };
      const stroke = (event) => {
        if (svg.hasPointerCapture(event.pointerId)) sketch(event);
      };

      if (dated) {
        svg.addEventListener('pointerdown', (event) => {
          point(event);
          drawCursor();
          if (event.button !== 0) return;
          if (frame.hand) {
            dropEnsemble();
            return startStroke(event);
          }
          if (!locate(event).inside) return;
          event.preventDefault();
          svg.focus({ preventScroll: true });
          svg.setPointerCapture(event.pointerId);
          drag = { x: event.clientX, ...shownNow(), perPixel: daysPerPixel(), moved: false };
        });
        svg.addEventListener('pointermove', (event) => {
          if (!drag) {
            point(event);
            if (frame.hand) stroke(event);
            return drawCursor();
          }
          const shift = (drag.x - event.clientX) * drag.perPixel;
          if (!drag.moved && Math.abs(event.clientX - drag.x) < 4) return;
          drag.moved = true;
          if (!pannable()) return pan(0);
          clearTimeout(gesture?.timer);
          preview(drag.from + shift, drag.to + shift);
        });
        const drop = () => {
          const moved = drag?.moved;
          drag = null;
          if (moved && gesture) settle();
        };
        svg.addEventListener('pointerup', drop);
        svg.addEventListener('pointercancel', drop);
        svg.addEventListener('wheel', (event) => {
          const { x, inside } = locate(event);
          if (!inside || drag || frame.hand) return;
          event.preventDefault();
          const lines = event.deltaMode === 1 ? 30 : 1;
          if (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)) pan(event.deltaX * lines * daysPerPixel());
          else zoom(Math.exp(event.deltaY * lines * (event.ctrlKey ? 0.01 : 0.002)), x);
          settleSoon();
        }, { passive: false });
        const moves = { PageUp: -1, PageDown: 1, Home: -columns, End: columns };
        const zooms = { '+': 0.8, '=': 0.8, '-': 1.25, _: 1.25 };
        const pans = { ArrowLeft: -1, ArrowRight: 1 };
        svg.addEventListener('keydown', (event) => {
          if (frame.hand && !Object.hasOwn(moves, event.key)) return;
          if (Object.hasOwn(pans, event.key)) {
            const { from, to } = shownNow();
            pan(pans[event.key] * (to - from) * (event.shiftKey ? 0.25 : 0.05));
          } else if (Object.hasOwn(zooms, event.key)) {
            zoom(zooms[event.key], (dataEnd - xLimit) / 2);
          } else if (Object.hasOwn(moves, event.key)) {
            cursor = { column: Math.max(0, Math.min(columns - 1, cursor.column + moves[event.key])), y: null };
            drawCursor();
          } else {
            return;
          }
          event.preventDefault();
          settleSoon();
        });
      } else {
        svg.addEventListener('pointerdown', startStroke);
        svg.addEventListener('pointermove', stroke);
      }

      for (const input of Object.values(inputs)) input.dispatchEvent(new Event('input'));
      for (const element of figure.querySelectorAll('.widget-presets, .widget-controls, .widget-toggle, .widget-actions')) element.hidden = false;
      status.hidden = false;
      if (dated) {
        find('ensemble').hidden = false;
        figure.querySelector('.widget-backtest').hidden = false;
        showSplit();
        press();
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
