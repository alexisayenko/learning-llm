import { xLimit, yLimit } from './plane.js';
import { greyPng } from './png.js';

const dayMs = 86400000;
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const pricePattern = /^(\d+\.?\d*|\.\d+)$/;
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const tickSteps = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600];
const tickRoom = 48;
const priceRoom = yLimit - 1;
const viewMargin = 1;
const priceStrides = [2, 4, 10, 20];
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

export function yearsBefore(day, years) {
  const end = new Date(day * dayMs);
  return Date.UTC(end.getUTCFullYear() - years, end.getUTCMonth(), end.getUTCDate()) / dayMs;
}

export const leastSpan = (series, fewest) => Math.ceil(((fewest + 2) * (series.at(-1).day - series[0].day)) / (series.length - 1));

export function clampWindow(series, from, to, fewest) {
  const first = series[0].day;
  const last = series.at(-1).day;
  const span = Math.max(leastSpan(series, fewest), to - from);
  if (span >= last - first) return null;
  const end = Math.min(last, Math.max(first + span, to));
  return { from: end - span, to: end };
}

export function yearsWindow(series, years, to, fewest) {
  return years ? clampWindow(series, yearsBefore(to, years), to, fewest) : null;
}

export function closesIn(series, window) {
  if (!window) return series;
  const cut = series.filter(({ day }) => day >= window.from - 1e-6 && day <= window.to + 1e-6);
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

export function viewOf(lowest, highest) {
  return { low: Math.floor(lowest) - viewMargin, high: Math.ceil(highest) + viewMargin };
}

export const fullView = { low: -yLimit, high: yLimit };

export function spreadOf(all, until = Infinity) {
  const series = all.filter(({ day }) => day <= until);
  const moves = [];
  for (let i = 1; i < series.length; i++) moves.push(Math.log(series[i].close / series[i - 1].close));
  if (moves.length < 2) return null;
  const mean = moves.reduce((sum, move) => sum + move, 0) / moves.length;
  const sigma = Math.sqrt(moves.reduce((sum, move) => sum + (move - mean) ** 2, 0) / (moves.length - 1));
  if (!(sigma > 0)) return null;
  return { sigma, last: series.at(-1).close, day: series.at(-1).day, closes: series.length, perDay: (series.at(-1).day - series[0].day) / moves.length };
}

export const coneLevels = [
  { share: 95, z: 1.96 },
  { share: 80, z: 1.2816 },
  { share: 50, z: 0.6745 },
];

export function coneAt(frame, x) {
  return coneOn(frame, dayAt(frame, x));
}

function coneOn(frame, day) {
  const days = Math.max(0, day - frame.spread.day);
  const steps = days / frame.spread.perDay;
  const ranges = coneLevels.map(({ share, z }) => {
    const factor = Math.exp(z * frame.spread.sigma * Math.sqrt(steps));
    return { share, low: frame.spread.last / factor, high: frame.spread.last * factor };
  });
  return { days, steps, ranges };
}

export function coneCover(frame) {
  const later = frame.series.filter(({ day }) => day > frame.spread.day);
  return {
    closes: later.length,
    inside: coneLevels.map(({ share }, level) => ({ share, count: later.filter(({ day, close }) => {
      const { low, high } = coneOn(frame, day).ranges[level];
      return close >= low && close <= high;
    }).length })),
  };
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
    const day = x > dataEnd + 1e-9 ? dayAt(frame, x) : Math.min(frame.to, dayAt(frame, x));
    if (day > series.at(-1).day) break;
    while (at < series.length - 2 && series[at + 1].day <= day) at++;
    const a = series[at];
    const b = series[at + 1];
    const close = a.close + ((b.close - a.close) * (day - a.day)) / (b.day - a.day);
    path[index] = Number(((close - frame.mid) / frame.step).toFixed(4));
  }
  return path;
}

export function chartGeo(frame, width, height) {
  const { low, high } = frame.view;
  const left = 14 + 6.4 * priceAt(frame, high).toFixed(frame.digits).length;
  const top = 10;
  const right = width - 10;
  const bottom = height - 34;
  const perX = (right - left) / (2 * xLimit);
  const perY = (bottom - top) / (high - low);
  return {
    width,
    height,
    left,
    top,
    right,
    bottom,
    sx: (x) => left + (x + xLimit) * perX,
    sy: (y) => top + (high - y) * perY,
    xAt: (px) => (px - left) / perX - xLimit,
    yAt: (py) => high - (py - top) / perY,
  };
}

const coneSteps = 40;
export const heatPeak = 0.85;

function normalShare(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = Math.exp((-z * z) / 2) * 0.3989422804 * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z < 0 ? tail : 1 - tail;
}

export function heatMarks({ id, kind, geo, cell, share, start = dataEnd }) {
  const from = geo.sx(start);
  const columns = Math.max(1, Math.round((geo.right - from) / cell));
  const rows = Math.max(1, Math.round((geo.bottom - geo.top) / cell));
  const wide = (geo.right - from) / columns;
  const tall = (geo.bottom - geo.top) / rows;
  const shares = new Float64Array(columns * rows);
  let peak = 0;
  for (let column = 0; column < columns; column++) {
    const inColumn = share(geo.xAt(from + (column + 0.5) * wide), rows, (edge) => geo.top + edge * tall);
    for (let row = 0; row < rows; row++) {
      shares[row * columns + column] = inColumn[row];
      peak = Math.max(peak, inColumn[row]);
    }
  }
  if (!(peak > 0)) return '';
  const shades = Array.from(shares, (value) => Math.round((255 * heatPeak * value) / peak));
  const box = `x="${from.toFixed(1)}" y="${geo.top}" width="${(geo.right - from).toFixed(1)}" height="${geo.bottom - geo.top}"`;
  return `<mask id="${id}"><image href="${greyPng(columns, rows, shades)}" ${box} preserveAspectRatio="none"/></mask>
<rect class="heat ${kind}" ${box} mask="url(#${id})"/>`;
}

export function coneMarks(frame, geo, id, cell = 4) {
  const { sigma, last, perDay, day } = frame.spread;
  const start = Math.min(dataEnd, xOfDay(frame, day));
  const heat = heatMarks({
    id,
    kind: 'cone-heat',
    geo,
    cell,
    start,
    share: (x, rows, edgeAt) => {
      const spread = sigma * Math.sqrt(Math.max(1e-9, dayAt(frame, x) - day) / perDay);
      const shareBelow = (py) => {
        const price = priceAt(frame, geo.yAt(py));
        return price > 0 ? normalShare(Math.log(price / last) / spread) : 0;
      };
      const shares = [];
      let above = shareBelow(edgeAt(0));
      for (let row = 0; row < rows; row++) {
        const below = shareBelow(edgeAt(row + 1));
        shares.push(above - below);
        above = below;
      }
      return shares;
    },
  });
  const xs = Array.from({ length: coneSteps + 1 }, (_, index) => start + (xLimit - start) * (index / coneSteps) ** 2);
  const at = xs.map((x) => coneAt(frame, x).ranges);
  const yOf = (price) => geo.sy(Math.max(-1e4, Math.min(1e4, (price - frame.mid) / frame.step)));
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
  return `${heat}\n${lines.join('\n')}`;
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
  const bandFrom = Math.min(xLimit, Math.max(dataEnd, xOfDay(frame, frame.last ?? frame.to)));
  const banded = right - sx(bandFrom) > 1;
  const edge = sx(bandFrom).toFixed(1);
  const parts = banded ? [`<rect class="band" x="${edge}" y="${top}" width="${(right - sx(bandFrom)).toFixed(1)}" height="${bottom - top}"/>`] : [];
  const { low, high } = frame.view;
  const most = Math.max(3, Math.floor((bottom - top) / 40));
  const stride = priceStrides.find((size) => (high - low) / size <= most) ?? priceStrides.at(-1);
  for (let i = low; i <= high; i++) {
    if (i % (stride / 2)) continue;
    const at = sy(i).toFixed(1);
    parts.push(`<path class="grid" d="M${left} ${at}H${right}"/>`);
    const price = priceAt(frame, i);
    if (i % stride || price < 0) continue;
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
    parts.push(`<text class="tick" x="${sx(dataEnd).toFixed(1)}" y="${bottom + 14}" text-anchor="middle">${dateOf(frame.to)}</text>`);
  }
  parts.push(`<path class="axis" d="M${left} ${top}V${bottom}H${right}"/>`);
  if (banded) parts.push(`<path class="band-edge" d="M${edge} ${top}V${bottom}"/>`);
  const start = (sx(bandFrom) + 5).toFixed(1);
  if (right - sx(bandFrom) > 50) parts.push(`<text class="tick band-label" y="${top + 14}"><tspan x="${start}">outside</tspan><tspan x="${start}" dy="13">the data</tspan></text>`);
  return parts.join('\n');
}
