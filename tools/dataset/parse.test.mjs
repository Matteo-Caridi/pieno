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

/** Reads a packed station back into a plain object. */
function unpack(data, row) {
  const [id, brand, address, city, province, highway, lat, lon, packed] = row;
  const prices = {};
  for (let i = 0; i < packed.length; i += 3) prices[data.priceKeys[packed[i]]] = [packed[i + 1], packed[i + 2]];
  return { id, brand, address, city, province, highway: highway === 1, lat: lat / 1e5, lon: lon / 1e5, prices };
}
const build = (s = stationsCsv, p = pricesCsv) => {
  const data = buildDataset(s, p);
  return { ...data, stations: data.stations.map((row) => unpack(data, row)) };
};

test('joins stations with their prices and keeps the extraction date', () => {
  const data = build();
  assert.equal(data.extractedOn, '2026-12-01');
  assert.deepEqual(data.stations.map((s) => s.id), [101, 102]);
  assert.deepEqual(data.stations[0].lat, 45.05);
});

test('stores prices in thousandths of a euro with their age in days', () => {
  const [ip] = build().stations;
  assert.deepEqual(ip.prices['benzina:self'], [1729, 1]);
  assert.deepEqual(ip.prices['benzina:servito'], [1899, 1]);
});

test('ignores branded premium fuels so prices stay comparable', () => {
  const [ip] = build().stations;
  assert.equal(Object.keys(ip.prices).length, 2);
});

test('keeps the lowest price when a station reports the same fuel twice', () => {
  const highway = build().stations[1];
  assert.deepEqual(highway.prices['gasolio:self'], [1779, 3]);
  assert.equal(highway.highway, true);
});

test('drops stations without valid coordinates and prices for unknown stations', () => {
  const ids = build().stations.map((s) => s.id);
  assert.ok(!ids.includes(103));
  assert.ok(!ids.includes(999));
});

test('drops typing errors and prices older than a month', () => {
  const rows = ['201', '202', '203', '204', '205'].map(
    (id, i) => `${id}|G|Q8|Stradale|N|VIA ${id}|TORINO|TO|45.0${i}|7.6${i}`,
  );
  const stations = [stationsCsv.split('\n')[0], stationsCsv.split('\n')[1], ...rows].join('\n');
  const prices = [
    pricesCsv.split('\n')[0],
    pricesCsv.split('\n')[1],
    '201|Benzina|1.899|1|30/11/2026 07:00:00',
    '202|Benzina|1.909|1|30/11/2026 07:00:00',
    '203|Benzina|1.132|1|30/11/2026 07:00:00',
    '204|Benzina|1.889|1|01/10/2026 07:00:00',
    '205|Benzina|1.919|1|30/11/2026 07:00:00',
  ].join('\n');
  const ids = build(stations, prices).stations.map((s) => s.id);
  assert.deepEqual(ids, [201, 202, 205]);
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
