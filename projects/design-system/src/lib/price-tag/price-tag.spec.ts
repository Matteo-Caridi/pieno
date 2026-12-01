import { TestBed } from '@angular/core/testing';
import { PriceTag } from './price-tag';

describe('PriceTag', () => {
  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(PriceTag);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('is one image for screen readers, with the price and unit spoken', () => {
    const el = render({ milli: 1859, unit: '€/litro' });
    expect(el.getAttribute('role')).toBe('img');
    expect(el.getAttribute('aria-label')).toBe('1,859 euro al litro');
    expect(el.querySelector('.digits')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the digits and applies tone and size classes', () => {
    const el = render({ milli: 1859, tone: 'best', size: 'lg' });
    expect(el.textContent?.replace(/\s/g, '')).toBe('1,859');
    expect(el.classList).toContain('pn-price-tag--best');
    expect(el.classList).toContain('pn-price-tag--lg');
  });
});
