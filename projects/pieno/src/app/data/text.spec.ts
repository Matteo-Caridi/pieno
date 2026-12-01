import { cleanAddress, daysBefore, titleCase } from './text';

describe('text helpers', () => {
  it('title-cases names without breaking abbreviations', () => {
    expect(titleCase("CORSO GIULIO CESARE")).toBe('Corso Giulio Cesare');
    expect(titleCase("C.SO D'AZEGLIO")).toBe("C.so D'Azeglio");
  });

  it('drops the postcode the city already gives', () => {
    expect(cleanAddress('VIA BOTTICELLI 179 10154')).toBe('Via Botticelli 179');
    expect(cleanAddress('VIA NIZZA 1')).toBe('Via Nizza 1');
  });

  it('counts days back from the extraction date', () => {
    expect(daysBefore('2026-12-01', 2)).toBe('2026-11-29');
    expect(daysBefore('2026-03-01', 1)).toBe('2026-02-28');
  });
});
