import { Injectable, effect, signal } from '@angular/core';
import { Fuel } from '../data/station';

const KEY = 'pieno.preferences';

interface Stored {
  fuel?: Fuel;
  map?: boolean;
}

function read(): Stored {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Stored;
  } catch {
    return {};
  }
}

/**
 * Two choices kept on the device so the next visit starts where this one
 * ended: the fuel and whether the map may be loaded. Nothing else is stored,
 * and nothing leaves the browser.
 */
@Injectable({ providedIn: 'root' })
export class Preferences {
  private readonly stored = read();

  readonly fuel = signal<Fuel>(this.stored.fuel ?? 'benzina');
  readonly mapAllowed = signal(this.stored.map ?? false);

  constructor() {
    effect(() => {
      const value: Stored = { fuel: this.fuel(), map: this.mapAllowed() };
      try {
        localStorage.setItem(KEY, JSON.stringify(value));
      } catch {
        // Storage can be disabled or full: the app works the same without it.
      }
    });
  }
}
