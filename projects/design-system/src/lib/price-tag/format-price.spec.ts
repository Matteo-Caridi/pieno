import { priceLabel, splitPrice } from './format-price';

describe('splitPrice', () => {
  it('raises the third decimal like a station sign', () => {
    expect(splitPrice(1729)).toEqual({ main: '1,72', last: '9' });
  });

  it('keeps trailing zeros', () => {
    expect(splitPrice(1800)).toEqual({ main: '1,80', last: '0' });
    expect(splitPrice(849)).toEqual({ main: '0,84', last: '9' });
  });
});

describe('priceLabel', () => {
  it('reads the full price in euro', () => {
    expect(priceLabel(1729)).toBe('1,729 euro');
  });
});
