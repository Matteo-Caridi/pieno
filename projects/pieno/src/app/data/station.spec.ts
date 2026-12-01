import { PackedDataset, unpackDataset } from './station';

describe('unpackDataset', () => {
  it('restores stations from the compact file', () => {
    const packed: PackedDataset = {
      extractedOn: '2026-11-30',
      source: 'MIMIT',
      priceKeys: ['benzina:self', 'gasolio:self'],
      stations: [[7, 'Ip', 'VIA ROMA 2', 'MONCALIERI', 'TO', 1, 4500000, 768500, [0, 1799, 0, 1, 2099, 3]]],
    };
    const [station] = unpackDataset(packed).stations;
    expect(station).toEqual({
      id: 7,
      brand: 'Ip',
      address: 'VIA ROMA 2',
      city: 'MONCALIERI',
      province: 'TO',
      highway: true,
      lat: 45,
      lon: 7.685,
      prices: { 'benzina:self': [1799, 0], 'gasolio:self': [2099, 3] },
    });
  });
});
