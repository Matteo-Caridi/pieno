import { boundingBox, distanceKm } from './geo';
import { Coordinates, PriceKey, Station } from './station';

export interface NearbyStation {
  station: Station;
  distanceKm: number;
  priceMilli: number;
  /** Days between the communication of the price and the extraction. */
  ageDays: number;
  /** Difference from the cheapest result, in thousandths of a euro. */
  deltaMilli: number;
  /** The price has not been confirmed for more than a week. */
  stale: boolean;
}

/** Stations change prices only when they need to: a week without updates is worth flagging. */
export const STALE_AFTER_DAYS = 7;
/**
 * Real discounts stay within about 10% of the local median; prices far below
 * it are typing errors that would otherwise top the list.
 */
const LOCAL_FLOOR = 0.85;

export function findNearby(
  stations: readonly Station[],
  center: Coordinates,
  radiusKm: number,
  priceKey: PriceKey,
): NearbyStation[] {
  const box = boundingBox(center, radiusKm);
  let results: Omit<NearbyStation, 'deltaMilli'>[] = [];

  for (const station of stations) {
    if (station.lat < box.minLat || station.lat > box.maxLat || station.lon < box.minLon || station.lon > box.maxLon) continue;
    const point = station.prices[priceKey];
    if (!point) continue;
    const distance = distanceKm(center, station);
    if (distance > radiusKm) continue;
    const [priceMilli, ageDays] = point;
    results.push({ station, distanceKm: distance, priceMilli, ageDays, stale: ageDays > STALE_AFTER_DAYS });
  }

  if (results.length >= 5) {
    const sorted = results.map((r) => r.priceMilli).sort((a, b) => a - b);
    const floor = sorted[sorted.length >> 1] * LOCAL_FLOOR;
    results = results.filter((r) => r.priceMilli >= floor);
  }

  results.sort((a, b) => a.priceMilli - b.priceMilli || a.distanceKm - b.distanceKm);
  const best = results[0]?.priceMilli ?? 0;
  return results.map((r) => ({ ...r, deltaMilli: r.priceMilli - best }));
}

export function cityCenter(stations: readonly Station[], city: string): Coordinates | null {
  const inCity = stations.filter((s) => s.city.localeCompare(city, 'it', { sensitivity: 'base' }) === 0);
  if (inCity.length === 0) return null;
  const lat = inCity.reduce((sum, s) => sum + s.lat, 0) / inCity.length;
  const lon = inCity.reduce((sum, s) => sum + s.lon, 0) / inCity.length;
  return { lat, lon };
}
