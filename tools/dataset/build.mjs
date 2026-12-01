import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { buildDataset } from './parse.mjs';

const BASE = 'https://www.mimit.gov.it/images/exportCSV';
const OUTPUT = process.argv[2] ?? 'projects/pieno/public/data/stations.json';

async function load(name) {
  const local = process.env.PIENO_CSV_DIR;
  if (local) return readFile(`${local}/${name}`, 'utf8');
  const response = await fetch(`${BASE}/${name}`);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return response.text();
}

const [stationsCsv, pricesCsv] = await Promise.all([
  load('anagrafica_impianti_attivi.csv'),
  load('prezzo_alle_8.csv'),
]);

const dataset = buildDataset(stationsCsv, pricesCsv);
if (dataset.stations.length < 1000) {
  throw new Error(`Only ${dataset.stations.length} stations parsed: refusing to publish a partial dataset`);
}

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(dataset));
console.log(`${dataset.stations.length} stations, extracted on ${dataset.extractedOn}`);
