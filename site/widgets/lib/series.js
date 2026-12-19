import { xLimit, yLimit } from './plane.js';

const dayMs = 86400000;
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const pricePattern = /^(\d+\.?\d*|\.\d+)$/;
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const tickSteps = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600];
const tickRoom = 48;
const priceRoom = yLimit - 1;
export const seriesFileLimit = 1000000;
export const seriesRowLimit = 20000;
export const priceLimit = 1e9;
export const dataEnd = 9;

export function dayOf(text) {
  const match = datePattern.exec(text);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / dayMs;
}

export const dateOf = (day) => new Date(Math.round(day) * dayMs).toISOString().slice(0, 10);

export const looksLikeSeries = (text) => (text.split(/\r?\n/).find((line) => line.trim() !== '') ?? '').includes(',');

export function parseSeries(text) {
  if (text.length > seriesFileLimit) return { error: 'the file is too large for a price series' };
  const rows = text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
  if (!rows.length) return { error: 'the file is empty' };
  const header = rows.shift().split(',').map((field) => field.trim().toLowerCase());
  const dateAt = header.indexOf('date');
  const closeAt = header.indexOf('close');
  if (dateAt < 0 || closeAt < 0) return { error: 'the first line does not name a Date column and a Close column' };
  if (rows.length < 2) return { error: 'the file has fewer than two rows of prices' };
  if (rows.length > seriesRowLimit) return { error: `the file has more than ${seriesRowLimit} rows` };
  const series = [];
  for (const [index, row] of rows.entries()) {
    const fields = row.split(',');
    if (fields.length !== header.length) return { error: `row ${index + 1} has ${fields.length} fields and the first line has ${header.length}` };
    const day = dayOf(fields[dateAt].trim());
    if (day === null) return { error: `the date in row ${index + 1} is not a real date written as YYYY-MM-DD` };
    const closeText = fields[closeAt].trim();
    const close = Number(closeText);
    if (!pricePattern.test(closeText) || !(close > 0) || close > priceLimit) return { error: `the close in row ${index + 1} is not a plain number above zero` };
    if (series.length && day <= series.at(-1).day) return { error: `the date in row ${index + 1} is not later than the date before it` };
    series.push({ day, close });
  }
  return { series };
}

export function lastYears(series, years) {
  if (!years) return series;
  const end = new Date(series.at(-1).day * dayMs);
  const from = Date.UTC(end.getUTCFullYear() - years, end.getUTCMonth(), end.getUTCDate()) / dayMs;
  const cut = series.filter(({ day }) => day >= from);
  return cut.length >= 2 ? cut : series;
}

export function frameOf(series, prefix = '') {
  const from = series[0].day;
  const to = series.at(-1).day;
  let low = Infinity;
  let high = -Infinity;
  for (const { close } of series) {
    low = Math.min(low, close);
    high = Math.max(high, close);
  }
  for (let power = -6; power <= 9; power++) {
    for (const factor of [1, 2, 2.5, 5]) {
      const step = factor * 10 ** power;
      const mid = Math.round((low + high) / (4 * step)) * 2 * step;
      if (high - mid <= priceRoom * step && mid - low <= priceRoom * step) {
        return { from, to, low, high, mid, step, digits: Math.max(0, -power), prefix, rows: series.length };
      }
    }
  }
  return null;
}

export function spreadOf(series) {
  const moves = [];
  for (let i = 1; i < series.length; i++) moves.push(Math.log(series[i].close / series[i - 1].close));
  if (moves.length < 2) return null;
  const mean = moves.reduce((sum, move) => sum + move, 0) / moves.length;
  const sigma = Math.sqrt(moves.reduce((sum, move) => sum + (move - mean) ** 2, 0) / (moves.length - 1));
  if (!(sigma > 0)) return null;
  return { sigma, last: series.at(-1).close, perDay: (series.at(-1).day - series[0].day) / moves.length };
}

export const coneLevels = [
  { share: 95, z: 1.96 },
  { share: 80, z: 1.2816 },
  { share: 50, z: 0.6745 },
];

export function coneAt(frame, x) {
  const days = Math.max(0, dayAt(frame, x) - frame.to);
  const steps = days / frame.spread.perDay;
  const ranges = coneLevels.map(({ share, z }) => {
    const factor = Math.exp(z * frame.spread.sigma * Math.sqrt(steps));
    return { share, low: frame.spread.last / factor, high: frame.spread.last * factor };
  });
  return { days, steps, ranges };
}

const dataWidth = dataEnd + xLimit;
export const dayAt = (frame, x) => frame.from + ((x + xLimit) / dataWidth) * (frame.to - frame.from);
export const xOfDay = (frame, day) => -xLimit + (dataWidth * (day - frame.from)) / (frame.to - frame.from);
export const priceAt = (frame, y) => frame.mid + y * frame.step;
export const money = (frame, value, digits = 2) => `${value < 0 ? '−' : ''}${frame.prefix}${Math.abs(value).toFixed(digits)}`;

export function resample(series, frame, columnX, columns) {
  const path = Array.from({ length: columns }, () => null);
  let at = 0;
  for (let index = 0; index < columns; index++) {
    const x = columnX(index);
    if (x > dataEnd + 1e-9) break;
    const day = Math.min(frame.to, dayAt(frame, x));
    while (at < series.length - 2 && series[at + 1].day <= day) at++;
    const a = series[at];
    const b = series[at + 1];
    const close = a.close + ((b.close - a.close) * (day - a.day)) / (b.day - a.day);
    path[index] = Number(((close - frame.mid) / frame.step).toFixed(4));
  }
  return path;
}

export function chartGeo(frame, width, height) {
  const left = 14 + 6.4 * priceAt(frame, yLimit).toFixed(frame.digits).length;
  const top = 10;
  const right = width - 10;
  const bottom = height - 34;
  const perX = (right - left) / (2 * xLimit);
  const perY = (bottom - top) / (2 * yLimit);
  return {
    width,
    height,
    left,
    top,
    right,
    bottom,
    sx: (x) => left + (x + xLimit) * perX,
    sy: (y) => top + (yLimit - y) * perY,
    xAt: (px) => (px - left) / perX - xLimit,
    yAt: (py) => yLimit - (py - top) / perY,
  };
}

const coneSteps = 20;
const heatFloor = 0.004;
export const heatPeak = 0.85;

function normalShare(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = Math.exp((-z * z) / 2) * 0.3989422804 * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z < 0 ? tail : 1 - tail;
}

function heatCells(frame, geo, heatCell) {
  const { sigma, last, perDay } = frame.spread;
  const from = geo.sx(dataEnd);
  const columns = Math.max(1, Math.round((geo.right - from) / heatCell));
  const rows = Math.max(1, Math.round((geo.bottom - geo.top) / heatCell));
  const wide = (geo.right - from) / columns;
  const tall = (geo.bottom - geo.top) / rows;
  const priceOf = (py) => priceAt(frame, geo.yAt(py));
  const cells = [];
  let peak = 0;
  for (let column = 0; column < columns; column++) {
    const days = dayAt(frame, geo.xAt(from + (column + 0.5) * wide)) - frame.to;
    const spread = sigma * Math.sqrt(days / perDay);
    const shareBelow = (price) => (price > 0 ? normalShare(Math.log(price / last) / spread) : 0);
    let above = shareBelow(priceOf(geo.top));
    for (let row = 0; row < rows; row++) {
      const below = shareBelow(priceOf(geo.top + (row + 1) * tall));
      const share = above - below;
      above = below;
      peak = Math.max(peak, share);
      cells.push({ column, row, share });
    }
  }
  return { cells, peak, from, wide, tall };
}

export function coneMarks(frame, geo, heatCell = 4) {
  const { cells, peak, from, wide, tall } = heatCells(frame, geo, heatCell);
  const parts = [];
  for (const { column, row, share } of cells) {
    const opacity = (heatPeak * share) / peak;
    if (opacity < heatFloor) continue;
    parts.push(`<rect x="${(from + column * wide).toFixed(1)}" y="${(geo.top + row * tall).toFixed(1)}" width="${wide.toFixed(2)}" height="${tall.toFixed(2)}" fill-opacity="${opacity.toFixed(3)}"/>`);
  }
  const xs = Array.from({ length: coneSteps + 1 }, (_, index) => dataEnd + (xLimit - dataEnd) * (index / coneSteps) ** 2);
  const at = xs.map((x) => coneAt(frame, x).ranges);
  const yOf = (price) => geo.sy(Math.max(-2 * yLimit, Math.min(2 * yLimit, (price - frame.mid) / frame.step)));
  const edge = (level, side) => `M${xs.map((x, index) => `${geo.sx(x).toFixed(1)} ${yOf(at[index][level][side]).toFixed(1)}`).join('L')}`;
  const lines = coneLevels.map((_, level) => `<path class="cone-edge" d="${edge(level, 'high')}${edge(level, 'low')}"/>`);
  let above = -Infinity;
  for (const [level, { share }] of [...coneLevels.entries()].reverse()) {
    const index = xs.findLastIndex((_, step) => yOf(at[step][level].low) <= geo.bottom - 2);
    if (index < coneSteps / 2) continue;
    const y = yOf(at[index][level].low) - 4;
    if (index === coneSteps && y - above < 11) continue;
    above = y;
    lines.push(`<text class="tick cone-label" x="${(geo.sx(xs[index]) - 4).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="end">${share}%</text>`);
  }
  return `<g class="heat">${parts.join('')}</g>\n${lines.join('\n')}`;
}

function dateTicks(frame, tickLimit) {
  const last = new Date(Math.floor(dayAt(frame, xLimit)) * dayMs);
  const first = new Date(frame.from * dayMs);
  const firstMonth = first.getUTCFullYear() * 12 + first.getUTCMonth() + (first.getUTCDate() === 1 ? 0 : 1);
  const lastMonth = last.getUTCFullYear() * 12 + last.getUTCMonth();
  const step = tickSteps.find((size) => Math.floor(lastMonth / size) - Math.ceil(firstMonth / size) + 1 <= tickLimit) ?? tickSteps.at(-1);
  const ticks = [];
  let shownYear = null;
  for (let month = Math.ceil(firstMonth / step) * step; month <= lastMonth; month += step) {
    const year = Math.floor(month / 12);
    const name = monthNames[month % 12];
    const text = step >= 12 ? String(year) : name;
    const below = step < 12 && year !== shownYear ? String(year) : '';
    shownYear = year;
    ticks.push({ x: xOfDay(frame, Date.UTC(year, month % 12, 1) / dayMs), text, below });
  }
  return ticks;
}

export function datedAxes(frame, geo) {
  const { left, top, right, bottom, sx, sy } = geo;
  const edge = sx(dataEnd).toFixed(1);
  const parts = [`<rect class="band" x="${edge}" y="${top}" width="${(right - sx(dataEnd)).toFixed(1)}" height="${bottom - top}"/>`];
  const sparse = bottom - top < 220;
  for (let i = -yLimit; i <= yLimit; i++) {
    const at = sy(i).toFixed(1);
    parts.push(`<path class="grid" d="M${left} ${at}H${right}"/>`);
    const price = priceAt(frame, i);
    if (i % (sparse ? 4 : 2) || price < 0) continue;
    parts.push(`<text class="tick" x="${left - 6}" y="${sy(i) + 4}" text-anchor="end">${price.toFixed(frame.digits)}</text>`);
  }
  const ticks = dateTicks(frame, Math.max(2, Math.floor((right - left) / tickRoom)));
  for (const { x, text, below } of ticks) {
    const at = sx(x).toFixed(1);
    parts.push(`<path class="grid" d="M${at} ${top}V${bottom}"/>`);
    parts.push(`<text class="tick" y="${bottom + 14}" text-anchor="middle"><tspan x="${at}">${text}</tspan>${below ? `<tspan x="${at}" dy="12">${below}</tspan>` : ''}</text>`);
  }
  if (!ticks.length) {
    parts.push(`<text class="tick" x="${left}" y="${bottom + 14}">${dateOf(frame.from)}</text>`);
    parts.push(`<text class="tick" x="${edge}" y="${bottom + 14}" text-anchor="middle">${dateOf(frame.to)}</text>`);
  }
  parts.push(`<path class="axis" d="M${left} ${top}V${bottom}H${right}"/>`);
  parts.push(`<path class="band-edge" d="M${edge} ${top}V${bottom}"/>`);
  const start = (sx(dataEnd) + 5).toFixed(1);
  parts.push(`<text class="tick band-label" y="${top + 14}"><tspan x="${start}">outside</tspan><tspan x="${start}" dy="13">the data</tspan></text>`);
  return parts.join('\n');
}
