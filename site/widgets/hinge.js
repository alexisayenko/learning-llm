import { equation, linePath, num, pad, plane, sx, sy, width, xLimit } from './lib/plane.js';

const start = { w: 1, b: -2 };
const labelRoom = 104;

const relu = (value) => Math.max(0, value);
const inner = (w, b) => equation(w, b).slice(4);
const bendOf = (w, b) => (w === 0 ? null : -b / w);
const inPlane = (x) => x !== null && Math.abs(x) <= xLimit;

function formula(w, b, on) {
  if (!on) return equation(w, b);
  return w === 0 ? `y = max(0, ${num(b)}) = ${num(relu(b))}` : `y = max(0, ${inner(w, b)})`;
}

function hingePath(w, b) {
  const bend = bendOf(w, b);
  const xs = inPlane(bend) ? [-xLimit, bend, xLimit] : [-xLimit, xLimit];
  return xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x)} ${sy(relu(w * x + b))}`).join('');
}

function bendMark(w, b) {
  const bend = bendOf(w, b);
  if (!inPlane(bend)) return '';
  const flatLeft = w > 0;
  const x = flatLeft ? Math.max(sx(bend) - 7, pad + labelRoom) : Math.min(sx(bend) + 7, width - pad - labelRoom);
  return `<circle class="intercept" cx="${sx(bend)}" cy="${sy(0)}" r="4"/>
<text class="intercept-label" x="${x}" y="${sy(0) - 8}" text-anchor="${flatLeft ? 'end' : 'start'}">x = −b/w = ${num(bend, 2)}</text>`;
}

function bendText(w, b) {
  const bend = bendOf(w, b);
  if (bend === null) return 'none: w = 0';
  return `${num(bend, 2)}${inPlane(bend) ? '' : ' (outside the plane)'}`;
}

function flatText(w, b, on) {
  if (!on) return 'none: ReLU is off';
  if (w === 0) return b > 0 ? 'none: the sum is never negative' : 'everywhere';
  return w > 0 ? 'left of the bend' : 'right of the bend';
}

function caption(w, b, on) {
  if (!on) return `Activation off: the plain line ${equation(w, b)} of chapter 10, with w in the place of k. Turn ReLU on to see what it cuts away.`;
  if (w === 0) return `With w = 0 there is no slope and no bend: the sum is ${num(b)} for every x, so the output is max(0, ${num(b)}) = ${num(relu(b))} everywhere.`;
  const bend = bendOf(w, b);
  const flat = w > 0 ? 'Left' : 'Right';
  const slope = w > 0 ? 'right' : 'left';
  const rest = `The dashed line is the sum ${inner(w, b)} before ReLU.`;
  if (!inPlane(bend)) {
    const seen = b > 0 ? 'only the sloped side is in view' : 'only the flat side is in view, and the output is 0 for every x shown';
    return `The bend is at x = −b/w = ${num(bend, 2)}, outside the plane: ${seen}. ${rest}`;
  }
  return `The dot is the bend, at x = −b/w = ${num(bend, 2)}. ${flat} of it the sum is negative and ReLU turns it into 0; ${slope} of it the sum passes through unchanged, with slope w = ${num(w)}. ${rest}`;
}

export function plot(w, b, on) {
  const label = on ? `Graph of ${formula(w, b, on)}${inPlane(bendOf(w, b)) ? `, a hinge with its bend at x = ${num(bendOf(w, b), 2)}` : ''}` : `Graph of ${equation(w, b)}, a straight line`;
  return plane({
    id: 'hinge-plot-area',
    attrs: `role="img" aria-label="${label}"`,
    content: on
      ? `<path class="under" d="${linePath(w, b)}"/>
<path class="line" d="${hingePath(w, b)}"/>
${bendMark(w, b)}`
      : `<path class="line" d="${linePath(w, b)}"/>`,
  });
}

const slider = (name, min, max) => `<div class="widget-slider">
<label for="hinge-${name}"><code>${name}</code> = <output id="hinge-${name}-value" for="hinge-${name}">${num(start[name])}</output></label>
<input type="range" id="hinge-${name}" min="${min}" max="${max}" step="0.1" value="${start[name]}">
</div>`;

export function html() {
  return `<p class="widget-equation"><code>${formula(start.w, start.b, true)}</code></p>
<div class="widget-plot">${plot(start.w, start.b, true)}</div>
<div class="widget-controls" hidden>
${slider('w', -4, 4)}
${slider('b', -6, 6)}
</div>
<label class="widget-toggle" for="hinge-relu" hidden><input type="checkbox" id="hinge-relu" checked> activation: ReLU</label>
<dl class="widget-readout">
<div><dt>bend, <code>x = −b/w</code></dt><dd id="hinge-bend">${bendText(start.w, start.b)}</dd></div>
<div><dt>flat at zero</dt><dd id="hinge-flat">${flatText(start.w, start.b, true)}</dd></div>
</dl>
<figcaption>${caption(start.w, start.b, true)}</figcaption>
<noscript><p>With JavaScript on, two sliders set <code>w</code> and <code>b</code>, a checkbox turns ReLU on and off, and the hinge follows.</p></noscript>`;
}

if (typeof document !== 'undefined') {
  for (const figure of document.querySelectorAll('[data-widget="hinge"]')) {
    const find = (selector) => figure.querySelector(selector);
    const inputs = { w: find('#hinge-w'), b: find('#hinge-b'), relu: find('#hinge-relu') };
    const redraw = () => {
      const w = Number(inputs.w.value);
      const b = Number(inputs.b.value);
      const on = inputs.relu.checked;
      find('#hinge-w-value').textContent = num(w);
      find('#hinge-b-value').textContent = num(b);
      find('.widget-equation code').textContent = formula(w, b, on);
      find('.widget-plot').innerHTML = plot(w, b, on);
      find('#hinge-bend').textContent = on ? bendText(w, b) : 'none: ReLU is off';
      find('#hinge-flat').textContent = flatText(w, b, on);
      find('figcaption').textContent = caption(w, b, on);
    };
    inputs.w.addEventListener('input', redraw);
    inputs.b.addEventListener('input', redraw);
    inputs.relu.addEventListener('change', redraw);
    find('.widget-controls').hidden = false;
    find('.widget-toggle').hidden = false;
    redraw();
  }
}
