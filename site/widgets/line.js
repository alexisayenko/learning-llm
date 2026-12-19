const size = 340;
const pad = 20;
const limit = 10;
const unit = (size - 2 * pad) / (2 * limit);
const start = { k: 2, b: 1 };
const sx = (x) => pad + (x + limit) * unit;
const sy = (y) => pad + (limit - y) * unit;
const num = (value) => String(Math.round(value * 10) / 10).replace('-', '−');

export function equation(k, b) {
  if (k === 0) return `y = ${num(b)}`;
  const slope = `${k < 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : num(Math.abs(k))}x`;
  return b === 0 ? `y = ${slope}` : `y = ${slope} ${b < 0 ? '−' : '+'} ${num(Math.abs(b))}`;
}

export function caption(k, b) {
  const climb = k === 0 ? 'no climb at all' : `${num(Math.abs(k))} ${k > 0 ? 'up' : 'down'}`;
  return `The dot is b = ${num(b)}, where the line crosses the Y axis. The dashed step is k = ${num(k)}: one to the right, ${climb}.`;
}

export function plot(k, b) {
  const min = pad;
  const max = size - pad;
  const parts = [];
  const labelAt = b + (k < 0 ? -0.8 : 0.8);
  for (let i = -limit; i <= limit; i++) {
    if (i === 0) continue;
    parts.push(`<path class="grid" d="M${sx(i)} ${min}V${max}M${min} ${sy(i)}H${max}"/>`);
    if (i % 2) continue;
    parts.push(`<text class="tick" x="${sx(i)}" y="${sy(0) + 12}" text-anchor="middle">${num(i)}</text>`);
    if (Math.abs(i - labelAt) < 1) continue;
    parts.push(`<text class="tick" x="${sx(0) - 5}" y="${sy(i) + 3}" text-anchor="end">${num(i)}</text>`);
  }
  const labelY = sy(labelAt) + 4;
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Graph of ${equation(k, b)}">
<clipPath id="line-plot-area"><rect x="${min}" y="${min}" width="${max - min}" height="${max - min}"/></clipPath>
${parts.join('\n')}
<path class="axis" d="M${min} ${sy(0)}H${max}M${sx(0)} ${min}V${max}"/>
<text class="tick" x="${max + 6}" y="${sy(0) + 3}">x</text>
<text class="tick" x="${sx(0)}" y="${min - 6}" text-anchor="middle">y</text>
<g clip-path="url(#line-plot-area)">
<path class="line" d="M${sx(-limit)} ${sy(-limit * k + b)}L${sx(limit)} ${sy(limit * k + b)}"/>
<path class="step" d="M${sx(0)} ${sy(b)}H${sx(1)}V${sy(b + k)}"/>
<circle class="intercept" cx="${sx(0)}" cy="${sy(b)}" r="4"/>
<text class="intercept-label" x="${sx(0) - 7}" y="${labelY}" text-anchor="end">b = ${num(b)}</text>
</g>
</svg>`;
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
