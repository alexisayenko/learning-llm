import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dateOf, parseSeries } from '../widgets/lib/series.js';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../widgets/data');
const [file, ticker, company] = process.argv.slice(2);

if (!file || !ticker || !company) {
  console.error('Usage: node site/tools/stooq.mjs <stooq-daily.csv> <TICKER> "<Company name>"');
  process.exit(1);
}
if (!/^[A-Z][A-Z0-9]{0,9}$/.test(ticker)) throw new Error('The ticker must be capital letters and digits, such as KO');
if (!/^[A-Za-z0-9 .,()-]+$/.test(company)) throw new Error('The company name may hold letters, digits, spaces and . , ( ) - only');

const { series, error } = parseSeries(readFileSync(file, 'utf8'));
if (error) throw new Error(`${file}: ${error}`);

const key = ticker.toLowerCase();
const csv = ['Date,Close', ...series.map(({ day, close }) => `${dateOf(day)},${close}`)].join('\n');
writeFileSync(
  join(dataDir, `${key}.js`),
  `export default {
  label: ${JSON.stringify(ticker)},
  company: ${JSON.stringify(company)},
  prefix: '$',
  source: 'stooq.com',
  csv: \`${csv}
\`,
};
`,
);

const keys = readdirSync(dataDir)
  .filter((name) => name.endsWith('.js') && name !== 'index.js')
  .map((name) => name.replace(/\.js$/, ''))
  .sort();
writeFileSync(
  join(dataDir, 'index.js'),
  `${keys.map((name) => `import ${name} from './${name}.js';`).join('\n')}

export const datasets = { ${keys.join(', ')} };
`,
);

console.log(`Wrote ${key}.js: ${series.length} closes of ${ticker}, ${dateOf(series[0].day)} to ${dateOf(series.at(-1).day)}. index.js lists ${keys.join(', ')}.`);
