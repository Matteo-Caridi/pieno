import { Injectable, signal } from '@angular/core';
import { Coordinates } from '../data/station';

export type LocationState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'located'; coords: Coordinates; label: string }
  | { status: 'denied' }
  | { status: 'unavailable' };

/**
 * The position is requested only after an explicit tap, stays in memory and is
 * never sent anywhere: the nearest stations are computed on the device.
 */
@Injectable({ providedIn: 'root' })
export class LocationService {
  readonly state = signal<LocationState>({ status: 'idle' });

  locate(): void {
    if (!('geolocation' in navigator)) {
      this.state.set({ status: 'unavailable' });
      return;
    }
    this.state.set({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (position) =>
        this.state.set({
          status: 'located',
          coords: { lat: position.coords.latitude, lon: position.coords.longitude },
          label: 'Vicino a te',
        }),
      (error) => this.state.set({ status: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  useCity(coords: Coordinates, city: string): void {
    this.state.set({ status: 'located', coords, label: city });
  }

  reset(): void {
    this.state.set({ status: 'idle' });
  }
}
