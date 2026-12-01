/**
 * Splits a price in thousandths of a euro the way Italian station totems show
 * it: two decimals at full size and the third one raised and smaller.
 * 1729 -> { main: '1,72', last: '9' }
 */
export function splitPrice(milli: number): { main: string; last: string } {
  const value = (milli / 1000).toFixed(3);
  const [units, decimals] = value.split('.');
  return { main: `${units},${decimals.slice(0, 2)}`, last: decimals[2] };
}

/** Spoken form for screen readers: "1 euro e 729 millesimi" reads poorly, cents read naturally. */
export function priceLabel(milli: number): string {
  return `${(milli / 1000).toLocaleString('it-IT', { minimumFractionDigits: 3 })} euro`;
}
