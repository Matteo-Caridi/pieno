export function titleCase(value: string): string {
  return value
    .toLocaleLowerCase('it-IT')
    .replace(/(^|[\s'(-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase('it-IT'));
}

/** Addresses often end with the postcode, which the city already says. */
export function cleanAddress(address: string): string {
  return titleCase(address.replace(/[\s,]+\d{5}\s*$/, '').replace(/\s{2,}/g, ' ').trim());
}

export function formatDay(iso: string): string {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
}

export function daysBefore(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
