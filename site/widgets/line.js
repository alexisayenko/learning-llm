import { equation, linePath, num, plane, sx, sy } from './lib/plane.js';

const start = { k: 2, b: 1 };

function caption(k, b) {
  const climb = k === 0 ? 'no climb at all' : `${num(Math.abs(k))} ${k > 0 ? 'up' : 'down'}`;
  return `The dot is b = ${num(b)}, where the line crosses the Y axis. The dashed step is k = ${num(k)}: one to the right, ${climb}.`;
}

export function plot(k, b) {
  const labelAt = b + (k < 0 ? -0.8 : 0.8);
  return plane({
    id: 'line-plot-area',
    attrs: `role="img" aria-label="Graph of ${equation(k, b)}"`,
    skipTick: (y) => Math.abs(y - labelAt) < 1,
    content: `<path class="line" d="${linePath(k, b)}"/>
<path class="step" d="M${sx(0)} ${sy(b)}H${sx(1)}V${sy(b + k)}"/>
<circle class="intercept" cx="${sx(0)}" cy="${sy(b)}" r="4"/>
<text class="intercept-label" x="${sx(0) - 7}" y="${sy(labelAt) + 4}" text-anchor="end">b = ${num(b)}</text>`,
  });
}

const slider = (name, min, max) => `<div class="widget-slider">
<label for="line-${name}"><code>${name}</code> = <output id="line-${name}-value" for="line-${name}">${num(start[name])}</output></label>
<input type="range" id="line-${name}" min="${min}" max="${max}" step="0.1" value="${start[name]}">
</div>`;

export function html() {
  return `<p class="widget-equation"><code>${equation(start.k, start.b)}</code></p>
<div class="widget-plot">${plot(start.k, start.b)}</div>
<div class="widget-controls" hidden>
${slider('k', -4, 4)}
${slider('b', -6, 6)}
</div>
<figcaption>${caption(start.k, start.b)}</figcaption>
<noscript><p>With JavaScript on, two sliders set <code>k</code> and <code>b</code> and the line follows.</p></noscript>`;
}

if (typeof document !== 'undefined') {
  for (const figure of document.querySelectorAll('[data-widget="line"]')) {
    const inputs = { k: figure.querySelector('#line-k'), b: figure.querySelector('#line-b') };
    const redraw = () => {
      const k = Number(inputs.k.value);
      const b = Number(inputs.b.value);
      figure.querySelector('#line-k-value').textContent = num(k);
      figure.querySelector('#line-b-value').textContent = num(b);
      figure.querySelector('.widget-equation code').textContent = equation(k, b);
      figure.querySelector('.widget-plot').innerHTML = plot(k, b);
      figure.querySelector('figcaption').textContent = caption(k, b);
    };
    inputs.k.addEventListener('input', redraw);
    inputs.b.addEventListener('input', redraw);
    figure.querySelector('.widget-controls').hidden = false;
    redraw();
  }
}
