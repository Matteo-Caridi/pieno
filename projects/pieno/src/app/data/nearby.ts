import { boundingBox, distanceKm } from './geo';
import { Coordinates, PriceKey, Station } from './station';

export interface NearbyStation {
  station: Station;
  distanceKm: number;
  priceMilli: number;
  updatedOn: string;
  /** Difference from the cheapest result, in thousandths of a euro. */
  deltaMilli: number;
  /** The price was communicated more than two days before the extraction. */
  stale: boolean;
}

const DAY_MS = 86_400_000;

export function findNearby(
  stations: readonly Station[],
  center: Coordinates,
  radiusKm: number,
  priceKey: PriceKey,
  extractedOn: string,
): NearbyStation[] {
  const box = boundingBox(center, radiusKm);
  const extracted = Date.parse(extractedOn);
  const results: Omit<NearbyStation, 'deltaMilli'>[] = [];

  for (const station of stations) {
    if (station.lat < box.minLat || station.lat > box.maxLat || station.lon < box.minLon || station.lon > box.maxLon) continue;
    const point = station.prices[priceKey];
    if (!point) continue;
    const distance = distanceKm(center, station);
    if (distance > radiusKm) continue;
    const [priceMilli, updatedOn] = point;
    results.push({
      station,
      distanceKm: distance,
      priceMilli,
      updatedOn,
      stale: extracted - Date.parse(updatedOn) > 2 * DAY_MS,
    });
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
