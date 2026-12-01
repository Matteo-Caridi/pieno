export type Fuel = 'benzina' | 'gasolio' | 'gpl' | 'metano';
export type Service = 'self' | 'servito';
export type PriceKey = `${Fuel}:${Service}`;

/** [price in thousandths of a euro, day the price was communicated (yyyy-mm-dd)] */
export type PricePoint = [number, string];

export interface Station {
  id: number;
  brand: string;
  name: string;
  address: string;
  city: string;
  province: string;
  highway: boolean;
  lat: number;
  lon: number;
  prices: Partial<Record<PriceKey, PricePoint>>;
}

export interface Dataset {
  extractedOn: string;
  source: string;
  stations: Station[];
}

export interface Coordinates {
  lat: number;
  lon: number;
}
