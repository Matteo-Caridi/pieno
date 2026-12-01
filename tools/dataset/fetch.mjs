/**
 * Downloads the two daily MIMIT exports into a folder.
 *
 * The ministry server often refuses connections from cloud providers, so the
 * same files are also looked up in public archives that copy them every day.
 * Every source is tried; the most recent extraction wins, the ministry first
 * on equal dates. Both files always come from the same source.
 *
 *   node tools/dataset/fetch.mjs <output-dir>
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { extractionDate } from './parse.mjs';

const FILES = ['anagrafica_impianti_attivi', 'prezzo_alle_8'];
const OUTPUT = process.argv[2] ?? 'csv';
const TIMEOUT_MS = 90_000;

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const SOURCES = [
  {
    name: 'mimit.gov.it',
    file: async (name) => (await get(`https://www.mimit.gov.it/images/exportCSV/${name}.csv`)).toString('utf8'),
  },
  {
    name: 'github.com/dariorovedo-dotcom/prezzi-carburante',
    file: async (name) =>
      (await get(`https://raw.githubusercontent.com/dariorovedo-dotcom/prezzi-carburante/main/${name}.csv`)).toString('utf8'),
  },
  {
    name: 'github.com/LucaDDDD/benzina-data',
    async file(name) {
      const base = 'https://raw.githubusercontent.com/LucaDDDD/benzina-data/main/data';
      this.latest ??= JSON.parse((await get(`${base}/last_update.json`)).toString('utf8')).ultima_estrazione;
      const [year, month, day] = this.latest.split('-');
      const gz = await get(`${base}/${year}/${month}/${name}-${year}${month}${day}.csv.gz`);
      return gunzipSync(gz).toString('utf8');
    },
  },
];

function check(name, text) {
  const [first = '', header = ''] = text.split(/\r?\n/, 2);
  const date = extractionDate(first);
  if (!date) throw new Error(`${name}: missing extraction date`);
  if (!/^idImpianto[|;]/i.test(header)) throw new Error(`${name}: unexpected header`);
  return date;
}

async function trySource(source) {
  const texts = await Promise.all(FILES.map((name) => source.file(name)));
  const dates = texts.map((text, i) => check(FILES[i], text));
  // The prices decide how fresh a source is.
  return { source, texts, date: dates[1] };
}

const results = await Promise.allSettled(SOURCES.map(trySource));
results.forEach((result, i) => {
  const outcome = result.status === 'fulfilled' ? `extraction ${result.value.date}` : result.reason.message;
  console.log(`${SOURCES[i].name}: ${outcome}`);
});

const best = results
  .filter((result) => result.status === 'fulfilled')
  .map((result) => result.value)
  .reduce((a, b) => (!a || b.date > a.date ? b : a), null);

if (!best) {
  console.error('No source available');
  process.exit(1);
}

await mkdir(OUTPUT, { recursive: true });
await Promise.all(FILES.map((name, i) => writeFile(`${OUTPUT}/${name}.csv`, best.texts[i])));
console.log(`Using ${best.source.name}, extraction ${best.date}`);
