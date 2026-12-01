import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Button, PriceTag, SegmentedControl, SegmentOption } from '@pieno/design-system';
import { formatDistance } from '../data/geo';
import { cityCenter, findNearby } from '../data/nearby';
import { Fuel, PriceKey, Service } from '../data/station';
import { StationsStore } from '../data/stations-store';
import { LocationService } from '../location/location';

const FUELS: readonly SegmentOption<Fuel>[] = [
  { value: 'benzina', label: 'Benzina' },
  { value: 'gasolio', label: 'Gasolio' },
  { value: 'gpl', label: 'GPL' },
  { value: 'metano', label: 'Metano' },
];

const SERVICES: readonly SegmentOption<Service>[] = [
  { value: 'self', label: 'Self' },
  { value: 'servito', label: 'Servito' },
];

const PAGE = 30;
const RADII = [5, 10, 25] as const;

@Component({
  selector: 'pn-finder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, PriceTag, SegmentedControl],
  templateUrl: './finder.html',
  styleUrl: './finder.scss',
})
export class Finder {
  protected readonly store = inject(StationsStore);
  protected readonly location = inject(LocationService);

  protected readonly fuels = FUELS;
  protected readonly services = SERVICES;
  protected readonly fuel = signal<Fuel>('benzina');
  /** LPG and methane are almost always sold attended, so the default follows the fuel. */
  protected readonly service = linkedSignal<Service>(() => (this.fuel() === 'gpl' || this.fuel() === 'metano' ? 'servito' : 'self'));
  protected readonly showServiceChoice = computed(() => this.fuel() === 'benzina' || this.fuel() === 'gasolio');

  protected readonly radiusKm = signal<number>(RADII[0]);
  protected readonly nextRadius = computed(() => RADII.find((r) => r > this.radiusKm()) ?? null);
  protected readonly visible = linkedSignal({ source: () => [this.fuel(), this.service(), this.radiusKm()], computation: () => PAGE });

  protected readonly cityQuery = signal('');
  protected readonly cityError = signal('');

  private readonly priceKey = computed<PriceKey>(() => `${this.fuel()}:${this.service()}`);

  protected readonly results = computed(() => {
    const state = this.location.state();
    if (state.status !== 'located' || !this.store.dataset.hasValue()) return [];
    return findNearby(this.store.stations(), state.coords, this.radiusKm(), this.priceKey(), this.store.extractedOn());
  });

  protected readonly best = computed(() => this.results()[0] ?? null);
  protected readonly rest = computed(() => this.results().slice(1, this.visible()));
  protected readonly hasMore = computed(() => this.results().length > this.visible());

  protected readonly summary = computed(() => {
    const fuel = FUELS.find((f) => f.value === this.fuel())!.label;
    const service = this.service() === 'self' ? 'self' : 'servito';
    return `${fuel} ${service}, prezzi in vigore alle 8 del ${formatDay(this.store.extractedOn())}`;
  });

  protected readonly distance = formatDistance;

  protected searchCity(event: Event): void {
    event.preventDefault();
    const query = this.cityQuery().trim();
    if (!query) {
      this.cityError.set('Scrivi il nome di un comune.');
      return;
    }
    const center = cityCenter(this.store.stations(), query);
    if (!center) {
      this.cityError.set(`Non troviamo distributori a “${query}”. Controlla il nome o scegli un comune dai suggerimenti.`);
      return;
    }
    this.cityError.set('');
    this.location.useCity(center, titleCase(query));
  }

  protected widen(): void {
    const next = this.nextRadius();
    if (next) this.radiusKm.set(next);
  }

  protected showMore(): void {
    this.visible.update((n) => n + PAGE);
  }

  protected cents(deltaMilli: number): string {
    return `+${(deltaMilli / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 })} cent`;
  }

  protected day(iso: string): string {
    return formatDay(iso, false);
  }

  protected brand(value: string): string {
    return value === 'Pompe Bianche' ? 'Pompa bianca' : value;
  }

  protected place(address: string, city: string): string {
    return `${titleCase(address)}, ${titleCase(city)}`;
  }

  protected directions(lat: number, lon: number): string {
    return `https://www.openstreetmap.org/directions?to=${lat}%2C${lon}`;
  }
}

function formatDay(iso: string, withYear = true): string {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(withYear ? {} : {}) });
}

function titleCase(value: string): string {
  return value.toLocaleLowerCase('it-IT').replace(/(^|[\s'-])(\p{L})/gu, (_, sep, ch) => sep + ch.toLocaleUpperCase('it-IT'));
}
