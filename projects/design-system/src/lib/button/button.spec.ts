import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button } from './button';

@Component({
  imports: [Button],
  template: `<button pnButton type="button" [loading]="loading()" (click)="clicks = clicks + 1">Cerca</button>`,
})
class Host {
  readonly loading = signal(false);
  clicks = 0;
}

describe('Button', () => {
  it('stays a native button and announces work in progress', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.classList).toContain('pn-button--primary');
    expect(button.getAttribute('aria-busy')).toBeNull();

    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.pn-button__spinner')).not.toBeNull();
  });
});
