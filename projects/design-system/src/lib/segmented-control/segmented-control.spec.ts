import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SegmentedControl } from './segmented-control';

@Component({
  imports: [SegmentedControl],
  template: `<pn-segmented-control legend="Carburante" [options]="options" [(value)]="value" fill />`,
})
class Host {
  readonly options = [
    { value: 'benzina', label: 'Benzina' },
    { value: 'gasolio', label: 'Gasolio' },
  ];
  readonly value = signal('benzina');
}

describe('SegmentedControl', () => {
  it('is a named group of native radios bound both ways', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('legend')?.textContent).toContain('Carburante');
    const radios = el.querySelectorAll<HTMLInputElement>('input[type=radio]');
    expect(radios.length).toBe(2);
    expect(radios[0].checked).toBe(true);
    expect(radios[0].name).toBe(radios[1].name);

    radios[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('gasolio');
    expect(el.querySelector('pn-segmented-control')?.classList).toContain('pn-segmented--fill');
  });
});
