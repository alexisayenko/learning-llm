import { num, pad, plane, sx, sy, unit, width, xLimit, yLimit } from './lib/plane.js';

const relu = (sum) => Math.max(0, sum);

function newLayer(count, from, to) {
  const hidden = [];
  for (let i = 0; i < count; i++) {
    const bend = from + ((to - from) * (i + 0.5)) / count;
    hidden.push({ weight: 1, bias: -bend });
  }
  return { hidden, output: { weights: hidden.map(() => 0), bias: 0 } };
}

function predict(layer, x) {
  let y = layer.output.bias;
  layer.hidden.forEach((neuron, i) => {
    y += layer.output.weights[i] * relu(neuron.weight * x + neuron.bias);
  });
  return y;
}

function adjustWeights(layer, x, expected, learningRate) {
  const { hidden, output } = layer;
  const error = expected - predict(layer, x);
  output.bias += learningRate * error;
  hidden.forEach((neuron, i) => {
    const hinge = relu(neuron.weight * x + neuron.bias);
    if (hinge === 0) return;
    const share = error * output.weights[i];
    output.weights[i] += learningRate * error * hinge;
    neuron.bias += learningRate * share;
    neuron.weight += learningRate * share * x;
  });
}

function trainEpoch(layer, points, learningRate) {
  for (const { x, y } of points) adjustWeights(layer, x, y, learningRate);
}

function loss(layer, points) {
  let sum = 0;
  for (const { x, y } of points) sum += (y - predict(layer, x)) ** 2;
  return sum / points.length;
}

const columnStep = 0.25;
const columns = Math.round((2 * xLimit) / columnStep) + 1;
const columnX = (index) => -xLimit + index * columnStep;
const presets = {
  wave: { label: 'Wave', y: (x) => 5 * Math.sin(x / 2.2) },
  tent: { label: 'Tent', y: (x) => Math.max(-6, 7 - 1.3 * Math.abs(x)) },
  step: { label: 'Step', y: (x) => -5 + 10 / (1 + Math.exp(-1.2 * x)) },
};
const presetPath = (name) => Array.from({ length: columns }, (_, index) => Number(presets[name].y(columnX(index)).toFixed(2)));
const pointsOf = (path) => path.flatMap((y, index) => (y === null ? [] : [{ x: columnX(index), y }]));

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
    const column = Math.max(0, Math.min(columns - 1, Math.round((x + xLimit) / columnStep)));
    path[column] = Number(Math.max(-yLimit, Math.min(yLimit, y)).toFixed(2));
  }
  return { path };
}

const count = (value) => value.toLocaleString('en-US');
const small = (value) => (value === 0 ? 'off' : String(value));
const neuronCounts = [...Array.from({ length: 20 }, (_, index) => index + 1), 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200];
const settings = {
  neurons: { label: 'neurons', values: neuronCounts, start: 6, text: String },
  epochs: { label: 'epochs', values: [10, 100, 1000, 10000, 100000, 1000000], start: 10000, text: count },
  rate: { label: 'learning rate', values: [0.000001, 0.00001, 0.0001, 0.001, 0.01], start: 0.0001, text: (value) => value.toFixed(6).replace(/0+$/, '') },
  tolerance: { label: 'tolerance', values: [0, 0.0001, 0.001, 0.01, 0.1, 1, 10], start: 0, text: small },
};
const lossLimit = 1e6;
const patience = 1000;
const frameBudget = 12;
const tableInterval = 150;
const palette = 6;
const lossText = (value) => {
  if (value >= 1e6) return value.toExponential(1);
  if (value >= 1) return value.toFixed(2);
  if (value >= 0.001 || value === 0) return value.toFixed(4);
  return value.toFixed(Math.min(12, 1 - Math.floor(Math.log10(value))));
};
const offText = (value) => num(Math.sqrt(value), 2);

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
const polyline = (xs, y) => xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(visible(y(x))).toFixed(1)}`).join('');

function bendsIn(layer, from, to) {
  return layer.hidden.map(bendOf).filter((bend) => bend !== null && bend > from && bend < to).sort((a, b) => a - b);
}

const layerPath = (layer) => polyline([-xLimit, ...bendsIn(layer, -xLimit, xLimit), xLimit], (x) => predict(layer, x));

function partPath(layer, i, hot) {
  const neuron = layer.hidden[i];
  const bend = bendOf(neuron);
  const xs = onPlane(bend) ? [-xLimit, bend, xLimit] : [-xLimit, xLimit];
  const d = polyline(xs, (x) => layer.output.weights[i] * relu(neuron.weight * x + neuron.bias));
  const dot = onPlane(bend) ? `<circle class="bend" cx="${sx(bend).toFixed(1)}" cy="${sy(0).toFixed(1)}" r="${hot ? 3.5 : 2}" style="fill:${colour(i)}"/>` : '';
  return `<g${hot ? ' class="hot"' : ''}><path class="part" d="${d}" style="stroke:${colour(i)}"/>${dot}</g>`;
}

function partPaths(layer, all, hot) {
  const count = layer.hidden.length;
  const many = count > 50;
  const faint = Math.max(many ? 0.2 : 0.35, Math.min(0.9, 6 / count));
  const rest = all ? layer.hidden.map((_, i) => (i === hot ? '' : partPath(layer, i, false))).join('') : '';
  return `<g${many ? ' class="many"' : ''} opacity="${(hot === null ? faint : faint * 0.6).toFixed(2)}">${rest}</g>${hot !== null && hot < count ? partPath(layer, hot, true) : ''}`;
}

const weightCells = (layer, i) => [fixed(layer.hidden[i].weight), fixed(layer.hidden[i].bias), bendText(layer.hidden[i]), fixed(layer.output.weights[i])];

const weightRows = (layer) =>
  layer.hidden
    .map((_, i) => `<tr data-neuron="${i}"><th scope="row"><span class="swatch" style="background:${colour(i)}"></span>${i + 1}</th>${weightCells(layer, i).map((text) => `<td>${text}</td>`).join('')}</tr>`)
    .join('');

function targetPath(path) {
  let d = '';
  let open = false;
  path.forEach((y, index) => {
    if (y === null) {
      open = false;
      return;
    }
    const point = `${sx(columnX(index)).toFixed(1)} ${sy(y).toFixed(1)}`;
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

function rangeOf(points) {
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

const startPreset = 'wave';
const startRun = () => trained(presetPath(startPreset), settings.neurons.start, settings.epochs.start, settings.rate.start);
const startStatus = ({ bestLoss, bestAt }) =>
  `This is ${settings.neurons.start} neurons after ${count(settings.epochs.start)} epochs on the wave: loss ${lossText(bestLoss)}${bestAt === settings.epochs.start ? '' : `, the best of the run, from epoch ${count(bestAt)}`}. Press Train to watch it happen from a flat line, or draw your own path on the plane first.`;

const slider = (name) => {
  const { label, values, start, text } = settings[name];
  return `<div class="widget-slider">
<label for="layer-${name}">${label} = <output id="layer-${name}-value" for="layer-${name}">${text(start)}</output></label>
<input type="range" id="layer-${name}" min="0" max="${values.length - 1}" step="1" value="${values.indexOf(start)}" aria-valuetext="${text(start)}">
</div>`;
};

const readout = (name, label, value) => `<div><dt>${label}</dt><dd id="layer-${name}">${value}</dd></div>`;

export function html() {
  const path = presetPath(startPreset);
  const points = pointsOf(path);
  const run = startRun();
  const { layer } = run;
  const neurons = settings.neurons.start;
  return `<p class="widget-equation"><code>${formula(neurons)}</code></p>
<div class="widget-plot">${plane({
    id: 'layer-plot-area',
    attrs: 'class="draw" role="img" aria-label="A plane to draw a path on, with the path and the polygonal line the layer has fitted to it"',
    content: `<g class="parts">${partPaths(layer, false, null)}</g>
<path class="target" d="${targetPath(path)}"/>
<path class="best-line" d=""/>
<path class="line" d="${layerPath(layer)}"/>`,
  })}</div>
<div class="widget-presets" role="group" aria-label="Path" hidden>
${Object.entries(presets).map(([name, { label }]) => `<button type="button" data-preset="${name}">${label}</button>`).join('\n')}
<button type="button" id="layer-clear">Clear</button>
<button type="button" id="layer-export" aria-label="Export the path as a file">Export</button>
<button type="button" id="layer-import" aria-label="Import a path from a file">Import</button>
<input type="file" id="layer-file" accept=".tsv,.txt,text/tab-separated-values,text/plain" aria-label="A path file to import" hidden>
</div>
<div class="widget-controls" hidden>
${slider('neurons')}
${slider('epochs')}
${slider('rate')}
${slider('tolerance')}
</div>
<label class="widget-toggle" for="layer-early" hidden><input type="checkbox" id="layer-early"> early stopping: stop when the loss has not improved for ${count(patience)} epochs</label>
<label class="widget-toggle" for="layer-keep" hidden><input type="checkbox" id="layer-keep" checked> keep the best weights of the run</label>
<label class="widget-toggle" for="layer-parts" hidden><input type="checkbox" id="layer-parts"> show each neuron's part of the sum</label>
<p class="widget-legend" hidden>Solid line: the layer's output — the sum. Dashed line: the best line of the run so far, when the solid one is worse. Thin coloured lines: each neuron's part of it, <code>c·max(0, w·x + b)</code>, its hinge times its output weight. Dots: where each hinge bends. At any <code>x</code>, the thin lines added together, plus <code>c0</code>, give the solid line.</p>
<div class="widget-actions" hidden>
<button type="button" id="layer-train">Train</button>
<button type="button" id="layer-reset">Reset</button>
</div>
<dl class="widget-readout">
${readout('epoch', 'epoch', count(settings.epochs.start))}
${readout('loss', 'loss', lossText(loss(layer, points)))}
${readout('best', 'best loss', lossText(run.bestLoss))}
${readout('best-at', 'best at epoch', count(run.bestAt))}
${readout('parameters', 'parameters', 3 * neurons + 1)}
${readout('bends', 'bends inside the path', usedBends(layer, points))}
</dl>
<p class="widget-weights-note">The layer is these numbers. One row is one hidden neuron: its weight <code>w</code>, its bias <code>b</code>, the bend they give at <code>x = −b/w</code> (“outside” when it is off the plane), and the weight <code>c</code> the output neuron gives its hinge. The output neuron's bias: <code>c0 = <span id="layer-c0">${fixed(layer.output.bias)}</span></code>.</p>
<div class="table-wrap widget-weights" tabindex="0" role="region" aria-label="The numbers of the layer"><table>
<thead><tr><th scope="col" aria-label="neuron">#</th><th scope="col"><code>w</code></th><th scope="col"><code>b</code></th><th scope="col">bend <code>x</code></th><th scope="col"><code>c</code></th></tr></thead>
<tbody>${weightRows(layer)}</tbody>
</table></div>
<p class="widget-status" role="status" hidden>${startStatus(run)}</p>
<figcaption>The thick pale line is the path; the solid line is the layer's output, a polygonal line; the dashed line is the best line of the run so far, drawn whenever the solid one is worse than it. Draw on the plane with the mouse or a finger: each <code>x</code> keeps one <code>y</code>, so drawing over a place again replaces what was there, and the path can be drawn in pieces — the layer is fitted only where a path is drawn. Each press of Train starts again: the bends are spread evenly across the drawn path (every hidden neuron gets <code>w</code> = 1 and a <code>b</code> that puts its bend in its own place), and every output weight <code>c</code> starts at 0, so the first line is flat. Then every epoch visits each point of the path and moves all the numbers a little, in the direction that lowers the squared error — gradient descent, the idea of chapter 12. The output neuron uses chapter 12's rule unchanged; the rule for the hidden neurons is the subject of the next chapter. The epochs, the learning rate and the tolerance change by a factor of ten per step. The learning rate starts at ${settings.rate.text(settings.rate.start)}, far smaller than in chapter 12, because here many numbers move at once and <code>x</code> reaches 13. The rate that works depends on the number of neurons, and the figure does not adjust it for you: ten times larger, 0.001, still works with a few neurons, but from about a dozen every step jumps past the target; ten times smaller is safe and ten times slower. Above 100 neurons even the starting rate is too large — with 200, use ${settings.rate.text(0.00001)}. The neurons slider moves one by one up to 20, then in larger steps up to 200. Training stops by whichever of five rules comes first: the epochs run out; you press Stop (the Train button while it runs); the loss falls below the tolerance — the loss you accept as “close enough”, a slider that moves by a factor of ten and starts at “off”; early stopping, when its box is ticked — the best loss of the run has not improved for ${count(patience)} epochs; or the loss grows without limit — the figure then says the step was too large. The status line names the rule. The readout shows the loss now, the best loss of the run and the epoch it came at, and the dashed line draws those best numbers: the solid line wanders, the dashed one moves only when a better loss is found. The loss does not only fall: one epoch can leave it higher than the one before, so the last epoch is not always the best. While “keep the best weights of the run” is ticked, the figure keeps a copy of the numbers that gave the best loss and, when the run ends, puts them back — the line, the table and the loss are then those of the best epoch, the two lines become one, and the status line says which epoch that was; untick it to see the last epoch as it is, with the dashed best line beside it. Redrawing the path during a run starts the best loss again, because the old one was measured on another path. Export saves the drawn path as a small text file, <code>path.tsv</code> — a row per drawn <code>x</code>: <code>x</code>, a tab, <code>y</code> — and Import, or dropping such a file on the plane, loads one; nothing is sent anywhere. A million epochs take about ten seconds with 6 neurons, about a minute with 50 and about six minutes with 200; the epoch counter shows the progress. The loss is the mean squared error over the drawn points. The first epochs are drawn one per frame, later ones in growing batches. You can redraw the path while training runs. The table lists every number of the layer and follows the training; point at a row to see that neuron's part of the sum on the plane.</figcaption>
<noscript><p>With JavaScript on, a path can be drawn on the plane, picked from three presets, or saved to and loaded from a file, the number of neurons, the epochs, the learning rate and the tolerance can be set, a Train button fits the layer to the path and keeps the best numbers of the run, and the table of the layer's numbers follows the training. The figure above shows ${neurons} neurons after ${count(settings.epochs.start)} epochs on the wave.</p></noscript>`;
}

if (typeof document !== 'undefined') {
  for (const figure of document.querySelectorAll('[data-widget="layer"]')) {
    const find = (selector) => figure.querySelector(selector);
    const svg = find('svg');
    const trainButton = find('#layer-train');
    const status = find('.widget-status');
    const partsToggle = find('#layer-parts');
    const earlyToggle = find('#layer-early');
    const keepToggle = find('#layer-keep');
    const inputs = { neurons: find('#layer-neurons'), epochs: find('#layer-epochs'), rate: find('#layer-rate'), tolerance: find('#layer-tolerance') };
    const chosen = (name) => settings[name].values[inputs[name].value];
    let path = presetPath(startPreset);
    let points = pointsOf(path);
    let { layer, bestLoss, bestAt } = startRun();
    let best = copyOf(layer);
    let before = copyOf(layer);
    let epoch = settings.epochs.start;
    let batch = 1;
    let frameId = 0;
    let lastColumn = null;
    let hot = null;
    let tableAt = 0;
    const tbody = find('.widget-weights tbody');

    const drawParts = () => {
      find('.parts').innerHTML = partPaths(layer, partsToggle.checked, hot);
    };

    const drawTable = () => {
      tableAt = performance.now();
      if (tbody.rows.length !== layer.hidden.length) tbody.innerHTML = weightRows(layer);
      layer.hidden.forEach((_, i) => {
        const cells = tbody.rows[i].cells;
        weightCells(layer, i).forEach((text, cell) => {
          if (cells[cell + 1].textContent !== text) cells[cell + 1].textContent = text;
        });
      });
      find('#layer-c0').textContent = fixed(layer.output.bias);
    };

    const idle = () => (points.length < 2 ? 'Draw a path on the plane, or pick one of the presets.' : 'Press Train to fit the layer to the path.');

    const draw = () => {
      find('.widget-equation code').textContent = formula(layer.hidden.length);
      find('.target').setAttribute('d', targetPath(path));
      find('.line').setAttribute('d', layerPath(layer));
      const current = points.length ? loss(layer, points) : NaN;
      find('.best-line').setAttribute('d', bestLoss < current ? layerPath(best) : '');
      drawParts();
      if (!frameId || performance.now() - tableAt > tableInterval) drawTable();
      find('#layer-epoch').textContent = count(epoch);
      find('#layer-loss').textContent = points.length ? lossText(current) : '—';
      find('#layer-best').textContent = bestLoss < Infinity ? lossText(bestLoss) : '—';
      find('#layer-best-at').textContent = bestLoss < Infinity ? count(bestAt) : '—';
      find('#layer-parameters').textContent = 3 * layer.hidden.length + 1;
      find('#layer-bends').textContent = usedBends(layer, points);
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
      stop(`${lead}${kept} Loss ${lossText(now)}: the line is about ${offText(now)} away from the path on average, with ${usedBends(layer, points)} bends inside the path. ${hint}`);
    };

    const frame = () => {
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
          return stop(`Stopped at epoch ${count(epoch)} of ${count(epochs)}: the learning rate ${settings.rate.text(learningRate)} is too large for this path and ${layer.hidden.length} neurons. Every step jumped further past the target, and the loss grew past ${count(lossLimit)}. Try a smaller rate, or fewer neurons.`);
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
      frameId = requestAnimationFrame(frame);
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
      frameId = requestAnimationFrame(frame);
    });

    find('#layer-reset').addEventListener('click', () => {
      reset();
      stop(idle());
    });

    const setPath = (next) => {
      path = next;
      points = pointsOf(path);
      forgetBest();
      if (frameId && points.length < 2) return stop(idle());
      if (!frameId) status.textContent = idle();
      draw();
    };

    for (const button of figure.querySelectorAll('[data-preset]')) {
      button.addEventListener('click', () => setPath(presetPath(button.dataset.preset)));
    }
    find('#layer-clear').addEventListener('click', () => setPath(path.map(() => null)));

    find('#layer-export').addEventListener('click', () => {
      if (!points.length) {
        if (!frameId) status.textContent = 'There is no path to export yet. Draw one first.';
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([pathText(path)], { type: 'text/tab-separated-values' }));
      link.download = 'path.tsv';
      link.click();
      URL.revokeObjectURL(link.href);
      if (!frameId) status.textContent = `Exported ${points.length} points as path.tsv: one row per drawn x, as x, a tab, y.`;
    });

    const importFile = async (file) => {
      if (!file) return;
      const { path: next, error } = file.size > fileLimit ? { error: 'the file is too large for a path' } : parsePath(await file.text());
      if (error) {
        status.textContent = `Could not import the file: ${error}. The path is unchanged. A path file has a first line “x”, a tab, “y”, then one row per point.`;
        return;
      }
      setPath(next);
      if (!frameId) status.textContent = `Imported a path of ${points.length} points. ${idle()}`;
    };
    const fileInput = find('#layer-file');
    find('#layer-import').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      importFile(fileInput.files[0]);
      fileInput.value = '';
    });
    svg.addEventListener('dragover', (event) => event.preventDefault());
    svg.addEventListener('drop', (event) => {
      event.preventDefault();
      importFile(event.dataTransfer.files[0]);
    });

    for (const name of Object.keys(inputs)) {
      inputs[name].addEventListener('input', () => {
        const text = settings[name].text(chosen(name));
        find(`#layer-${name}-value`).textContent = text;
        inputs[name].setAttribute('aria-valuetext', text);
      });
    }
    inputs.neurons.addEventListener('input', () => {
      if (chosen('neurons') === layer.hidden.length) return;
      reset();
      stop(idle());
    });
    partsToggle.addEventListener('change', () => {
      find('.widget-legend').hidden = !partsToggle.checked;
      drawParts();
    });
    const setHot = (next) => {
      if (next === hot) return;
      tbody.rows[hot]?.classList.remove('hot');
      hot = next;
      tbody.rows[hot]?.classList.add('hot');
      drawParts();
    };
    tbody.addEventListener('pointerover', (event) => {
      const row = event.target.closest('tr');
      if (row) setHot(Number(row.dataset.neuron));
    });
    tbody.addEventListener('pointerleave', () => setHot(null));

    const sketch = (event) => {
      const box = svg.getBoundingClientRect();
      const scale = width / box.width;
      const x = ((event.clientX - box.left) * scale - pad) / unit - xLimit;
      const y = yLimit - ((event.clientY - box.top) * scale - pad) / unit;
      const column = Math.max(0, Math.min(columns - 1, Math.round((x + xLimit) / columnStep)));
      const value = Math.max(-yLimit, Math.min(yLimit, y));
      const next = [...path];
      const from = lastColumn ?? { column, value };
      const span = Math.abs(column - from.column);
      for (let i = 0; i <= span; i++) {
        const part = span ? i / span : 1;
        next[Math.round(from.column + (column - from.column) * part)] = Number((from.value + (value - from.value) * part).toFixed(2));
      }
      lastColumn = { column, value };
      setPath(next);
    };

    svg.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      svg.setPointerCapture(event.pointerId);
      lastColumn = null;
      sketch(event);
    });
    svg.addEventListener('pointermove', (event) => {
      if (svg.hasPointerCapture(event.pointerId)) sketch(event);
    });

    for (const input of Object.values(inputs)) input.dispatchEvent(new Event('input'));
    for (const element of figure.querySelectorAll('.widget-presets, .widget-controls, .widget-toggle, .widget-actions')) element.hidden = false;
    status.hidden = false;
    draw();
  }
}
