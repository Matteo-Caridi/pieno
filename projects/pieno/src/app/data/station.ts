export type Fuel = 'benzina' | 'gasolio' | 'gpl' | 'metano';
export type Service = 'self' | 'servito';
export type PriceKey = `${Fuel}:${Service}`;

/** [price in thousandths of a euro, days between the communication and the extraction] */
export type PricePoint = readonly [milli: number, ageDays: number];

export interface Station {
  id: number;
  brand: string;
  address: string;
  city: string;
  province: string;
  highway: boolean;
  lat: number;
  lon: number;
  prices: Partial<Record<PriceKey, PricePoint>>;
}

/** Shape of `stations.json`, packed to keep the download small (see tools/dataset). */
export interface PackedDataset {
  extractedOn: string;
  source: string;
  priceKeys: PriceKey[];
  stations: [
    id: number,
    brand: string,
    address: string,
    city: string,
    province: string,
    highway: 0 | 1,
    latE5: number,
    lonE5: number,
    prices: number[],
  ][];
}

export interface Dataset {
  extractedOn: string;
  stations: Station[];
}

export interface Coordinates {
  lat: number;
  lon: number;
}

export function unpackDataset(packed: PackedDataset): Dataset {
  const stations = packed.stations.map(([id, brand, address, city, province, highway, lat, lon, flat]) => {
    const prices: Station['prices'] = {};
    for (let i = 0; i < flat.length; i += 3) prices[packed.priceKeys[flat[i]]] = [flat[i + 1], flat[i + 2]];
    return { id, brand, address, city, province, highway: highway === 1, lat: lat / 1e5, lon: lon / 1e5, prices };
  });
  return { extractedOn: packed.extractedOn, stations };
}
