import { equation, linePath, num, pad, plane, sx, sy, unit, width, xLimit, yLimit } from './lib/plane.js';

const predict = (neuron, x) => neuron.weight * x + neuron.bias;

function adjustWeights(neuron, x, expected, output, learningRate) {
  const error = expected - output;
  neuron.bias += learningRate * error;
  neuron.weight += learningRate * error * x;
}

function trainEpoch(neuron, points, learningRate) {
  for (const { x, y } of points) adjustWeights(neuron, x, y, predict(neuron, x), learningRate);
}

function loss(neuron, points) {
  let sum = 0;
  for (const { x, y } of points) sum += (y - predict(neuron, x)) ** 2;
  return sum / points.length;
}

const startPoints = [{ x: 0, y: 3 }, { x: 1, y: 5 }];
const names = ['A', 'B'];
const count = (value) => value.toLocaleString('en-US');
const small = (value) => (value === 0 ? 'off' : value.toFixed(Math.round(-Math.log10(value))));
const settings = {
  epochs: { label: 'epochs', values: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000], start: 1000, text: count },
  rate: { label: 'learning rate', values: [0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3], start: 0.01, text: String },
  tolerance: { label: 'tolerance', values: [0, 1e-9, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 0.01, 0.1, 1], start: 1e-6, text: small },
};
const lossLimit = 1e9;
const idle = 'Drag the two points, set the three sliders, then press Train.';
const moved = 'A point moved. Press Train to start again from k = 0, b = 0.';

const minus = (text) => text.replace('-', '−');
const decimal = (value) => {
  if (Math.abs(value) >= 1e5) return minus(value.toExponential(2));
  return minus(value.toFixed(4)).replace(/^−(0\.0+)$/, '$1');
};
const lossText = (value) => {
  if (value >= 1e6 || (value > 0 && value < 0.00001)) return minus(value.toExponential(1));
  return value < 1 ? value.toFixed(6) : value.toFixed(2);
};
const coords = ({ x, y }) => `(${num(x)}, ${num(y)})`;
const labelPlace = ({ x, y }) => ({ x: x > 9 ? -9 : 9, y: y > 8 ? 17 : -9, 'text-anchor': x > 9 ? 'end' : 'start' });
const attrs = (values) => Object.entries(values).map(([name, value]) => `${name}="${value}"`).join(' ');
const errorPath = (neuron, { x, y }) => `M${sx(x)} ${sy(y)}V${sy(predict(neuron, x))}`;

const pointMark = (point, index) =>
  `<g class="point" role="slider" aria-label="Point ${names[index]}" aria-valuemin="${-xLimit}" aria-valuemax="${xLimit}" aria-valuenow="${point.x}" aria-valuetext="x = ${point.x}, y = ${point.y}" transform="translate(${sx(point.x)} ${sy(point.y)})">
<circle class="point-hit" r="18"/>
<circle class="point-dot" r="6"/>
<text class="point-label" ${attrs(labelPlace(point))}>${names[index]} ${coords(point)}</text>
</g>`;

const slider = (name) => {
  const { label, values, start, text } = settings[name];
  return `<div class="widget-slider">
<label for="neuron-${name}">${label} = <output id="neuron-${name}-value" for="neuron-${name}">${text(start)}</output></label>
<input type="range" id="neuron-${name}" min="0" max="${values.length - 1}" step="1" value="${values.indexOf(start)}" aria-valuetext="${text(start)}">
</div>`;
};

const readout = (name, label, value) => `<div><dt>${label}</dt><dd id="neuron-${name}">${value}</dd></div>`;

const resultRow = (neuron, point, index) => {
  const output = predict(neuron, point.x);
  return `<tr><th scope="row">${names[index]} ${coords(point)}</th><td>${num(point.y)}</td><td>${decimal(output)}</td><td>${decimal(point.y - output)}</td></tr>`;
};

export function html() {
  const neuron = { weight: 0, bias: 0 };
  return `<p class="widget-equation"><code>${equation(0, 0, 2)}</code></p>
<div class="widget-plot">${plane({
    id: 'neuron-plot-area',
    attrs: 'role="group" aria-label="Two points that can be moved, and the line the neuron draws"',
    content: `${startPoints.map((point) => `<path class="step" d="${errorPath(neuron, point)}"/>`).join('\n')}
<path class="line" d="${linePath(0, 0)}"/>`,
    above: startPoints.map(pointMark).join('\n'),
  })}</div>
<div class="widget-controls" hidden>
${slider('epochs')}
${slider('rate')}
${slider('tolerance')}
</div>
<div class="widget-actions" hidden>
<button type="button" id="neuron-train">Train</button>
<button type="button" id="neuron-reset">Reset</button>
</div>
<dl class="widget-readout">
${readout('epoch', 'epoch', 0)}
${readout('weight', 'weight <code>k</code>', decimal(0))}
${readout('bias', 'bias <code>b</code>', decimal(0))}
${readout('loss', 'loss', lossText(loss(neuron, startPoints)))}
</dl>
<div class="table-wrap"><table class="widget-result">
<thead><tr><th scope="col">point</th><th scope="col">real <code>y</code></th><th scope="col">prediction</th><th scope="col">error</th></tr></thead>
<tbody>${startPoints.map((point, index) => resultRow(neuron, point, index)).join('')}</tbody>
</table></div>
<p class="widget-status" role="status" hidden>${idle}</p>
<figcaption>Each press of Train starts the neuron at weight <code>k</code> = 0 and bias <code>b</code> = 0 and runs this chapter's loop — predict, compare, adjust, for each point in turn — for the chosen number of epochs, or until the loss falls below the tolerance. The tolerance is the loss we accept as "close enough": training stops early once the loss is under it, and "off" always runs every epoch. The epochs and the learning rate start at the chapter's values, ${count(settings.epochs.start)} and ${settings.rate.start}. With too few epochs the line stops short of the points (<a href="#how-many-epochs-are-enough">How many epochs are enough?</a>). A small learning rate needs many more epochs; a large one jumps over the target, and past a limit set by how far the points are from the Y axis the loss grows and the figure stops (<a href="#a-smaller-learning-rate-is-not-more-precise">A smaller learning rate is not more precise</a>). At ${settings.rate.start} a steep line between two neighbouring <code>x</code> far from the Y axis needs close to 100,000 epochs. A dashed segment is a point's error. The loss is the mean squared error; the figure computes it only to show it and to notice when it grows. The first epochs are drawn one per frame, later ones in growing batches. Finding <code>k</code> and <code>b</code> is training; predicting is what the trained neuron then does for a new <code>x</code>.</figcaption>
<noscript><p>With JavaScript on, the two points can be dragged, the epochs, the learning rate and the tolerance can be set, and a Train button lets the neuron find the line.</p></noscript>`;
}

if (typeof document !== 'undefined') {
  for (const figure of document.querySelectorAll('[data-widget="neuron"]')) {
    const find = (selector) => figure.querySelector(selector);
    const svg = find('svg');
    const marks = [...figure.querySelectorAll('.point')];
    const errors = [...figure.querySelectorAll('.step')];
    const trainButton = find('#neuron-train');
    const status = find('.widget-status');
    const inputs = { epochs: find('#neuron-epochs'), rate: find('#neuron-rate'), tolerance: find('#neuron-tolerance') };
    const chosen = (name) => settings[name].values[inputs[name].value];
    const points = startPoints.map((point) => ({ ...point }));
    const neuron = { weight: 0, bias: 0 };
    let epoch = 0;
    let batch = 1;
    let frameId = 0;

    const draw = () => {
      const finite = Number.isFinite(neuron.weight) && Number.isFinite(neuron.bias);
      if (finite) {
        find('.widget-equation code').textContent = equation(neuron.weight, neuron.bias, 2);
        find('.line').setAttribute('d', linePath(neuron.weight, neuron.bias));
        find('#neuron-weight').textContent = decimal(neuron.weight);
        find('#neuron-bias').textContent = decimal(neuron.bias);
        find('#neuron-loss').textContent = lossText(loss(neuron, points));
        find('.widget-result tbody').innerHTML = points.map((point, index) => resultRow(neuron, point, index)).join('');
      }
      find('#neuron-epoch').textContent = count(epoch);
      points.forEach((point, index) => {
        const mark = marks[index];
        const label = mark.querySelector('text');
        if (finite) errors[index].setAttribute('d', errorPath(neuron, point));
        mark.setAttribute('transform', `translate(${sx(point.x)} ${sy(point.y)})`);
        mark.setAttribute('aria-valuenow', point.x);
        mark.setAttribute('aria-valuetext', `x = ${point.x}, y = ${point.y}`);
        for (const [name, value] of Object.entries(labelPlace(point))) label.setAttribute(name, value);
        label.textContent = `${names[index]} ${coords(point)}`;
      });
    };

    const setBusy = (busy) => {
      trainButton.disabled = busy;
      for (const input of Object.values(inputs)) input.disabled = busy;
    };

    const stop = (message) => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      setBusy(false);
      if (status.textContent !== message) status.textContent = message;
      draw();
    };

    const frame = () => {
      const epochs = chosen('epochs');
      const learningRate = chosen('rate');
      const tolerance = chosen('tolerance');
      const verdict = () =>
        points.every(({ x, y }) => Math.abs(y - predict(neuron, x)) < 0.005)
          ? 'Both predictions match the points to two decimals.'
          : 'The predictions are still off: see the errors above.';
      for (let i = 0; i < Math.floor(batch); i++) {
        const before = { ...neuron };
        trainEpoch(neuron, points, learningRate);
        epoch++;
        const now = loss(neuron, points);
        if (!(now < lossLimit)) {
          if (!Number.isFinite(now)) Object.assign(neuron, before);
          return stop(`Stopped at epoch ${count(epoch)} of ${count(epochs)}: the learning rate ${learningRate} is too large for these points. Every step jumped further past the target, and the loss grew past ${count(lossLimit)}.`);
        }
        if (now < tolerance) {
          return stop(`Stopped early at epoch ${count(epoch)} of ${count(epochs)}: the loss ${lossText(now)} fell below the tolerance ${small(tolerance)}. ${verdict()}`);
        }
        if (epoch === epochs) {
          const above = tolerance ? `, still above the tolerance ${small(tolerance)}` : '';
          return stop(`The epochs ran out at epoch ${count(epochs)}: loss ${lossText(now)}${above}. ${verdict()}`);
        }
      }
      batch *= 1.04;
      draw();
      frameId = requestAnimationFrame(frame);
    };

    trainButton.addEventListener('click', () => {
      neuron.weight = 0;
      neuron.bias = 0;
      epoch = 0;
      batch = 1;
      setBusy(true);
      status.textContent = 'Training…';
      draw();
      frameId = requestAnimationFrame(frame);
    });

    find('#neuron-reset').addEventListener('click', () => {
      neuron.weight = 0;
      neuron.bias = 0;
      epoch = 0;
      stop(idle);
    });

    for (const name of Object.keys(inputs)) {
      inputs[name].addEventListener('input', () => {
        const text = settings[name].text(chosen(name));
        find(`#neuron-${name}-value`).textContent = text;
        inputs[name].setAttribute('aria-valuetext', text);
      });
    }

    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, Math.round(value)));

    const place = (index, x, y, hop = 0) => {
      const point = points[index];
      x = clamp(x, xLimit);
      y = clamp(y, yLimit);
      if (x === points[1 - index].x) x = hop && Math.abs(x + hop) <= xLimit ? x + hop : point.x;
      if (x === point.x && y === point.y) return;
      point.x = x;
      point.y = y;
      stop(moved);
    };

    marks.forEach((mark, index) => {
      mark.tabIndex = 0;
      mark.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        mark.focus();
        mark.setPointerCapture(event.pointerId);
      });
      mark.addEventListener('pointermove', (event) => {
        if (!mark.hasPointerCapture(event.pointerId)) return;
        const box = svg.getBoundingClientRect();
        const scale = width / box.width;
        const x = ((event.clientX - box.left) * scale - pad) / unit - xLimit;
        const y = yLimit - ((event.clientY - box.top) * scale - pad) / unit;
        place(index, x, y);
      });
      mark.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
        if (!step) return;
        event.preventDefault();
        place(index, points[index].x + step[0], points[index].y + step[1], step[0]);
      });
    });

    for (const input of Object.values(inputs)) input.dispatchEvent(new Event('input'));
    find('.widget-controls').hidden = false;
    find('.widget-actions').hidden = false;
    status.hidden = false;
    draw();
  }
}
