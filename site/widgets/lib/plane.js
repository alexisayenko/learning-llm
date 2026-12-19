export const height = 340;
export const pad = 20;
export const yLimit = 10;
export const xLimit = 13;
export const unit = (height - 2 * pad) / (2 * yLimit);
export const width = 2 * (pad + xLimit * unit);
export const sx = (x) => pad + (x + xLimit) * unit;
export const sy = (y) => pad + (yLimit - y) * unit;
export const squareGeo = {
  width,
  height,
  left: pad,
  top: pad,
  right: width - pad,
  bottom: height - pad,
  sx,
  sy,
  xAt: (px) => (px - pad) / unit - xLimit,
  yAt: (py) => yLimit - (py - pad) / unit,
};
export const num = (value, digits = 1) => String(Number(value.toFixed(digits))).replace('-', '−');

export function equation(k, b, digits = 1) {
  k = Number(k.toFixed(digits));
  b = Number(b.toFixed(digits));
  if (k === 0) return `y = ${num(b, digits)}`;
  const slope = `${k < 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : num(Math.abs(k), digits)}x`;
  return b === 0 ? `y = ${slope}` : `y = ${slope} ${b < 0 ? '−' : '+'} ${num(Math.abs(b), digits)}`;
}

export const linePath = (k, b) => `M${sx(-xLimit)} ${sy(-xLimit * k + b)}L${sx(xLimit)} ${sy(xLimit * k + b)}`;

export function plane({ id, attrs, content, above = '', skipTick = () => false, axes = null, geo = squareGeo }) {
  const min = pad;
  const max = height - pad;
  const right = width - pad;
  const parts = [];
  for (let i = -xLimit; i <= xLimit; i++) {
    if (i === 0) continue;
    parts.push(`<path class="grid" d="M${sx(i)} ${min}V${max}"/>`);
    if (i % 2) continue;
    parts.push(`<text class="tick" x="${sx(i)}" y="${sy(0) + 12}" text-anchor="middle">${num(i)}</text>`);
  }
  for (let i = -yLimit; i <= yLimit; i++) {
    if (i === 0) continue;
    parts.push(`<path class="grid" d="M${min} ${sy(i)}H${right}"/>`);
    if (i % 2 || skipTick(i)) continue;
    parts.push(`<text class="tick" x="${sx(0) - 5}" y="${sy(i) + 3}" text-anchor="end">${num(i)}</text>`);
  }
  return `<svg viewBox="0 0 ${geo.width} ${geo.height}" ${attrs}>
<clipPath id="${id}"><rect x="${geo.left}" y="${geo.top}" width="${geo.right - geo.left}" height="${geo.bottom - geo.top}"/></clipPath>
${axes === null ? `${parts.join('\n')}
<path class="axis" d="M${min} ${sy(0)}H${right}M${sx(0)} ${min}V${max}"/>
<text class="tick" x="${right + 6}" y="${sy(0) + 3}">x</text>
<text class="tick" x="${sx(0)}" y="${min - 6}" text-anchor="middle">y</text>` : `<g class="axes">${axes}</g>`}
<g clip-path="url(#${id})">
${content}
</g>
${above}
</svg>`;
}
