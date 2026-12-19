import { height, pad, sx, sy, width, xLimit, yLimit } from './plane.js';

const dayMs = 86400000;
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const pricePattern = /^(\d+\.?\d*|\.\d+)$/;
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const tickSteps = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600];
const tickLimit = 14;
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

function dateTicks(frame) {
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

export function datedAxes(frame) {
  const top = pad;
  const bottom = height - pad;
  const right = width - pad;
  const parts = [`<rect class="band" x="${sx(dataEnd)}" y="${top}" width="${right - sx(dataEnd)}" height="${bottom - top}"/>`];
  for (let i = -yLimit; i <= yLimit; i++) {
    parts.push(`<path class="grid" d="M${pad} ${sy(i)}H${right}"/>`);
    const price = priceAt(frame, i);
    if (i % 2 || price < 0) continue;
    parts.push(`<text class="tick" x="${pad - 4}" y="${sy(i) + 3}" text-anchor="end">${price.toFixed(frame.digits)}</text>`);
  }
  const ticks = dateTicks(frame);
  for (const { x, text, below } of ticks) {
    const at = sx(x).toFixed(1);
    parts.push(`<path class="grid" d="M${at} ${top}V${bottom}"/>`);
    parts.push(`<text class="tick" y="${bottom + 10}" text-anchor="middle"><tspan x="${at}">${text}</tspan>${below ? `<tspan x="${at}" dy="9">${below}</tspan>` : ''}</text>`);
  }
  if (!ticks.length) {
    parts.push(`<text class="tick" x="${pad}" y="${bottom + 11}">${dateOf(frame.from)}</text>`);
    parts.push(`<text class="tick" x="${sx(dataEnd)}" y="${bottom + 11}" text-anchor="middle">${dateOf(frame.to)}</text>`);
  }
  parts.push(`<path class="axis" d="M${pad} ${top}V${bottom}H${right}"/>`);
  parts.push(`<path class="band-edge" d="M${sx(dataEnd)} ${top}V${bottom}"/>`);
  const middle = (sx(dataEnd) + right) / 2;
  parts.push(`<text class="tick band-label" y="${top + 11}" text-anchor="middle"><tspan x="${middle}">outside</tspan><tspan x="${middle}" dy="10">the data</tspan></text>`);
  return parts.join('\n');
}
