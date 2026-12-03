import { Injectable, computed, signal } from '@angular/core';

type Choice = 'light' | 'dark' | null;
const KEY = 'pieno.theme';

function read(): Choice {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Light or dark: follows the system until the user picks one with the button
 * in the masthead, then remembers it on this device.
 */
@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly system = signal(this.media.matches);
  private readonly choice = signal<Choice>(read());

  readonly dark = computed(() => (this.choice() ?? (this.system() ? 'dark' : 'light')) === 'dark');

  constructor() {
    this.media.addEventListener('change', () => this.system.set(this.media.matches));
    this.apply();
  }

  toggle(): void {
    const next = this.dark() ? 'light' : 'dark';
    this.choice.set(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage can be disabled: the choice still holds for this visit.
    }
    this.apply();
  }

  private apply(): void {
    const choice = this.choice();
    if (choice) document.documentElement.dataset['theme'] = choice;
    else delete document.documentElement.dataset['theme'];
  }
}
