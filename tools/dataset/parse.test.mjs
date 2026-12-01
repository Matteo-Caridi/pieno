import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDataset, normaliseFuel, parseCommunicationDate, splitRow } from './parse.mjs';

const stationsCsv = [
  'Estrazione del 2026-12-01',
  'idImpianto|Gestore|Bandiera|Tipo Impianto|Nome Impianto|Indirizzo|Comune|Provincia|Latitudine|Longitudine',
  '101|ROSSI SRL|Api-Ip|Stradale|IP Nizza|VIA NIZZA 1|TORINO|TO|45.05|7.67',
  '102|BIANCHI SNC|Pompe Bianche|Autostradale|AREA SERVIZIO|A4 KM 12|SETTIMO|TO|45.14|7.77',
  '103|VERDI|Q8|Stradale|SENZA COORDINATE|VIA X|TORINO|TO||',
].join('\n');

const pricesCsv = [
  'Estrazione del 2026-12-01',
  'idImpianto|descCarburante|prezzo|isSelf|dtComu',
  '101|Benzina|1.729|1|30/11/2026 07:12:00',
  '101|Benzina|1.899|0|30/11/2026 07:12:00',
  '101|Benzina WR 100|1.999|1|30/11/2026 07:12:00',
  '102|Gasolio|1.789|1|27/11/2026 18:40:00',
  '102|Gasolio|1.779|1|28/11/2026 18:40:00',
  '103|Benzina|1.700|1|30/11/2026 07:12:00',
  '999|Benzina|1.500|1|30/11/2026 07:12:00',
].join('\n');

test('joins stations with their prices and keeps the extraction date', () => {
  const data = buildDataset(stationsCsv, pricesCsv);
  assert.equal(data.extractedOn, '2026-12-01');
  assert.deepEqual(data.stations.map((s) => s.id), [101, 102]);
});

test('stores prices in thousandths of a euro, split by self and attended service', () => {
  const [ip] = buildDataset(stationsCsv, pricesCsv).stations;
  assert.deepEqual(ip.prices['benzina:self'], [1729, '2026-11-30']);
  assert.deepEqual(ip.prices['benzina:servito'], [1899, '2026-11-30']);
});

test('ignores branded premium fuels so prices stay comparable', () => {
  const [ip] = buildDataset(stationsCsv, pricesCsv).stations;
  assert.equal(Object.keys(ip.prices).length, 2);
});

test('keeps the lowest price when a station reports the same fuel twice', () => {
  const highway = buildDataset(stationsCsv, pricesCsv).stations[1];
  assert.deepEqual(highway.prices['gasolio:self'], [1779, '2026-11-28']);
  assert.equal(highway.highway, true);
});

test('drops stations without valid coordinates and prices for unknown stations', () => {
  const ids = buildDataset(stationsCsv, pricesCsv).stations.map((s) => s.id);
  assert.ok(!ids.includes(103));
  assert.ok(!ids.includes(999));
});

test('understands the legacy semicolon separator', () => {
  const legacy = stationsCsv.replaceAll('|', ';');
  const legacyPrices = pricesCsv.replaceAll('|', ';');
  assert.equal(buildDataset(legacy, legacyPrices).stations.length, 2);
});

test('rebuilds station names that contain the separator', () => {
  const row = '40820|STOIL SIMPLE | gestori.prezzibenzina.it|Pompe Bianche|Stradale|STOIL SIMPLE | gestori.prezzibenzina.it|VIA ROMA 1|ALESSANDRIA|AL|44.91|8.70';
  const cells = splitRow(row, '|', 10);
  assert.equal(cells.length, 10);
  assert.equal(cells[4], 'STOIL SIMPLE | gestori.prezzibenzina.it');
  assert.equal(cells[8], '44.91');
});

test('helpers', () => {
  assert.equal(normaliseFuel(' GPL '), 'gpl');
  assert.equal(normaliseFuel('Blue Diesel'), null);
  assert.equal(parseCommunicationDate('05/03/2026 08:00:00'), '2026-03-05');
});
