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
      name: r['nome impianto'],
      address: r['indirizzo'],
      city: r['comune'],
      province: r['provincia'],
      highway: /autostrad/i.test(r['tipo impianto'] ?? ''),
      lat: Math.round(lat * 1e5) / 1e5,
      lon: Math.round(lon * 1e5) / 1e5,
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

/**
 * Joins stations and prices into the compact shape served to the app.
 * Prices are stored in thousandths of a euro to avoid floating point noise.
 */
export function buildDataset(stationsCsv, pricesCsv) {
  const { date, stations } = parseStations(stationsCsv);
  const { prices } = parsePrices(pricesCsv);
  const byStation = new Map();
  for (const p of prices) {
    if (!stations.has(p.id)) continue;
    const entry = byStation.get(p.id) ?? {};
    const key = `${p.fuel}:${p.self ? 'self' : 'servito'}`;
    const current = entry[key];
    const milli = Math.round(p.price * 1000);
    if (!current || milli < current[0]) entry[key] = [milli, p.updatedOn];
    byStation.set(p.id, entry);
  }
  const out = [];
  for (const [id, station] of stations) {
    const stationPrices = byStation.get(id);
    if (stationPrices) out.push({ ...station, prices: stationPrices });
  }
  return { extractedOn: date, source: 'MIMIT, licenza IODL 2.0', stations: out };
}
