import { findInArea, findNearby } from './nearby';
import { Station } from './station';

const origin = { lat: 45.07, lon: 7.687 };

function station(id: number, lat: number, lon: number, milli: number, age = 0): Station {
  return {
    id,
    brand: 'Q8',
    address: 'VIA ROMA 1',
    city: 'TORINO',
    province: 'TO',
    highway: false,
    lat,
    lon,
    prices: { 'benzina:self': [milli, age] },
  };
}

describe('findNearby', () => {
  const stations = [
    station(1, 45.08, 7.69, 1879),
    station(2, 45.075, 7.688, 1859),
    station(3, 45.09, 7.69, 1859),
    station(4, 45.071, 7.687, 1899, 9),
    station(5, 45.072, 7.686, 1909),
    station(6, 45.2, 7.69, 1700),
  ];

  it('keeps the circle, sorts by price then distance and measures the gap from the cheapest', () => {
    const results = findNearby(stations, origin, 5, 'benzina:self');
    expect(results.map((r) => r.station.id)).toEqual([2, 3, 1, 4, 5]);
    expect(results.map((r) => r.deltaMilli)).toEqual([0, 0, 20, 40, 50]);
  });

  it('flags prices older than a week', () => {
    const results = findNearby(stations, origin, 5, 'benzina:self');
    expect(results.find((r) => r.station.id === 4)?.stale).toBe(true);
    expect(results.find((r) => r.station.id === 1)?.stale).toBe(false);
  });

  it('drops a price far below the local median, a typing error', () => {
    const withTypo = [...stations, station(7, 45.073, 7.687, 1132)];
    expect(findNearby(withTypo, origin, 5, 'benzina:self')[0].station.id).toBe(2);
  });

  it('ignores stations without the requested fuel', () => {
    expect(findNearby(stations, origin, 5, 'gpl:servito')).toEqual([]);
  });
});

describe('findInArea', () => {
  it('follows the area on screen and still measures distance from the origin', () => {
    const stations = [station(1, 45.19, 7.88, 1849), station(2, 45.075, 7.688, 1859)];
    const results = findInArea(stations, { minLat: 45.15, maxLat: 45.25, minLon: 7.8, maxLon: 7.95 }, origin, 'benzina:self');
    expect(results.map((r) => r.station.id)).toEqual([1]);
    expect(results[0].distanceKm).toBeGreaterThan(15);
  });
});
