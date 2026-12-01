/**
 * Parsing of the two daily CSV exports published by the Italian Ministry of
 * Enterprises (MIMIT): the registry of active stations and the prices in force
 * at 8 a.m. Both files start with a line like "Estrazione del 2026-12-01",
 * followed by a header row. Since February 2026 the separator is "|".
 */

const FUEL_KEYS = new Map([
  ['benzina', 'benzina'],
  ['gasolio', 'gasolio'],
  ['gpl', 'gpl'],
  ['metano', 'metano'],
]);

export function splitLines(text) {
  return text.replace(/^﻿/, '').split(/\r?\n/).filter((line) => line.trim() !== '');
}

export function detectSeparator(headerLine) {
  if (headerLine.includes('|')) return '|';
  if (headerLine.includes(';')) return ';';
  return ',';
}

export function extractionDate(firstLine) {
  const match = firstLine.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

/**
 * Some station names contain the separator itself, written with spaces around
 * it ("STOIL SIMPLE | gestori.prezzibenzina.it"). When a row has too many
 * cells, glue back the fragments split on " | ".
 */
export function splitRow(line, separator, expected) {
  const cells = line.split(separator);
  for (let i = cells.length - 1; i > 0 && cells.length > expected; i--) {
    if (cells[i].startsWith(' ') && cells[i - 1].endsWith(' ')) {
      cells.splice(i - 1, 2, `${cells[i - 1]}${separator}${cells[i]}`);
    }
  }
  return cells;
}

function toRecords(text) {
  const lines = splitLines(text);
  const date = extractionDate(lines[0] ?? '');
  const headerIndex = date ? 1 : 0;
  const separator = detectSeparator(lines[headerIndex] ?? '');
  const header = lines[headerIndex].split(separator).map((h) => h.trim().toLowerCase());
  const records = [];
  for (const line of lines.slice(headerIndex + 1)) {
    const cells = splitRow(line, separator, header.length);
    if (cells.length !== header.length) continue;
    const record = {};
    header.forEach((key, i) => (record[key] = cells[i].trim()));
    records.push(record);
  }
  return { date, records };
}

function parseNumber(value) {
  const n = Number(String(value).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** "dd/mm/yyyy hh:mm:ss" -> ISO date string (yyyy-mm-dd) */
export function parseCommunicationDate(value) {
  const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

export function normaliseFuel(description) {
  return FUEL_KEYS.get(String(description).trim().toLowerCase()) ?? null;
}

const isInItaly = (lat, lon) => lat > 35 && lat < 48 && lon > 6 && lon < 19;

export function parseStations(text) {
  const { date, records } = toRecords(text);
  const stations = new Map();
  for (const r of records) {
    const lat = parseNumber(r['latitudine']);
    const lon = parseNumber(r['longitudine']);
    if (lat === null || lon === null || !isInItaly(lat, lon)) continue;
    stations.set(r['idimpianto'], {
      id: Number(r['idimpianto']),
      brand: r['bandiera'],
      address: r['indirizzo'],
      city: r['comune'],
      province: r['provincia'],
      highway: /autostrad/i.test(r['tipo impianto'] ?? ''),
      lat,
      lon,
    });
  }
  return { date, stations };
}

export function parsePrices(text) {
  const { date, records } = toRecords(text);
  const prices = [];
  for (const r of records) {
    const fuel = normaliseFuel(r['desccarburante']);
    const price = parseNumber(r['prezzo']);
    if (!fuel || price === null || price <= 0 || price > 5) continue;
    prices.push({
      id: r['idimpianto'],
      fuel,
      self: r['isself'] === '1',
      price,
      updatedOn: parseCommunicationDate(r['dtcomu']),
    });
  }
  return { date, prices };
}

export const PRICE_KEYS = [
  'benzina:self',
  'benzina:servito',
  'gasolio:self',
  'gasolio:servito',
  'gpl:self',
  'gpl:servito',
  'metano:self',
  'metano:servito',
];

/** Prices communicated longer ago than this are no longer published. */
export const MAX_AGE_DAYS = 30;
/** A price outside these ratios of the national median is a typing error. */
const PLAUSIBLE = { min: 0.7, max: 1.5 };

const DAY_MS = 86_400_000;
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Joins stations and prices into the compact shape served to the app:
 *
 *   { extractedOn, source, priceKeys, stations: [[id, brand, address, city,
 *     province, highway, latE5, lonE5, [keyIndex, milli, ageDays, ...]]] }
 *
 * Prices are integers in thousandths of a euro, coordinates integers in
 * hundred-thousandths of a degree: the file stays small and free of floating
 * point noise. The station name is left out, the app does not show it.
 */
export function buildDataset(stationsCsv, pricesCsv) {
  const { date, stations } = parseStations(stationsCsv);
  const { date: pricesDate, prices } = parsePrices(pricesCsv);
  const extractedOn = pricesDate ?? date;

  const byStation = new Map();
  const byKey = new Map(PRICE_KEYS.map((key) => [key, []]));
  for (const p of prices) {
    if (!stations.has(p.id)) continue;
    const age = p.updatedOn && extractedOn ? daysBetween(p.updatedOn, extractedOn) : 0;
    if (age > MAX_AGE_DAYS) continue;
    const key = `${p.fuel}:${p.self ? 'self' : 'servito'}`;
    const milli = Math.round(p.price * 1000);
    const entry = byStation.get(p.id) ?? new Map();
    const current = entry.get(key);
    if (!current || milli < current.milli) entry.set(key, { milli, age: Math.max(0, age) });
    byStation.set(p.id, entry);
  }
  for (const entry of byStation.values()) {
    for (const [key, point] of entry) byKey.get(key).push(point.milli);
  }
  const bounds = new Map(
    [...byKey].filter(([, values]) => values.length).map(([key, values]) => {
      const m = median(values);
      return [key, { min: m * PLAUSIBLE.min, max: m * PLAUSIBLE.max }];
    }),
  );

  const out = [];
  for (const [id, s] of stations) {
    const entry = byStation.get(id);
    if (!entry) continue;
    const packed = [];
    for (const [key, { milli, age }] of entry) {
      const { min, max } = bounds.get(key);
      if (milli < min || milli > max) continue;
      packed.push(PRICE_KEYS.indexOf(key), milli, age);
    }
    if (!packed.length) continue;
    out.push([
      s.id,
      s.brand,
      s.address,
      s.city,
      s.province,
      s.highway ? 1 : 0,
      Math.round(s.lat * 1e5),
      Math.round(s.lon * 1e5),
      packed,
    ]);
  }
  return { extractedOn, source: 'MIMIT, licenza IODL 2.0', priceKeys: PRICE_KEYS, stations: out };
}
