import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, untracked, linkedSignal, signal } from '@angular/core';
import { Button, PriceTag, SegmentedControl, SegmentOption, priceLabel } from '@pieno/design-system';
import { formatDistance } from '../data/geo';
import { Area, NearbyStation, cityCenter, findInArea, findNearby } from '../data/nearby';
import { Fuel, PriceKey, Service } from '../data/station';
import { StationsStore } from '../data/stations-store';
import { Colophon } from '../colophon/colophon';
import { cleanAddress, daysBefore, formatDay, titleCase } from '../data/text';
import { LocationService } from '../location/location';
import { StationMap } from '../map/station-map';
import { Preferences } from '../preferences/preferences';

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

type Radius = '5' | '10' | '25';
const RADII: readonly SegmentOption<Radius>[] = [
  { value: '5', label: '5 km' },
  { value: '10', label: '10 km' },
  { value: '25', label: '25 km' },
];

type View = 'lista' | 'mappa';

const PAGE = 30;
const WIDE = '(min-width: 900px)';

@Component({
  selector: 'pn-finder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Colophon, NgTemplateOutlet, PriceTag, SegmentedControl, StationMap],
  host: { '[class.is-located]': "location.state().status === 'located' && store.dataset.hasValue()" },
  templateUrl: './finder.html',
  styleUrl: './finder.scss',
})
export class Finder {
  protected readonly store = inject(StationsStore);
  protected readonly location = inject(LocationService);
  private readonly preferences = inject(Preferences);

  protected readonly fuels = FUELS;
  protected readonly services = SERVICES;
  protected readonly radii = RADII;

  protected readonly fuel = this.preferences.fuel;
  /** LPG and methane are almost always sold attended, so the default follows the fuel. */
  protected readonly service = linkedSignal<Service>(() => (this.fuel() === 'gpl' || this.fuel() === 'metano' ? 'servito' : 'self'));
  protected readonly showServiceChoice = computed(() => this.fuel() === 'benzina' || this.fuel() === 'gasolio');
  protected readonly unit = computed(() => (this.fuel() === 'metano' ? '€/kg' : '€/litro'));

  protected readonly radius = signal<Radius>('5');
  protected readonly radiusKm = computed(() => Number(this.radius()));
  protected readonly nextRadius = computed(() => RADII.find((r) => Number(r.value) > this.radiusKm()) ?? null);

  /** On narrow screens the list and the map take turns; on wide ones they sit side by side. */
  protected readonly view = signal<View>('lista');
  protected readonly wide = signal(matchMedia(WIDE).matches);
  protected readonly showList = computed(() => this.wide() || this.view() === 'lista');

  protected readonly visible = linkedSignal({ source: () => [this.fuel(), this.service(), this.radius()], computation: () => PAGE });
  protected readonly selected = linkedSignal<readonly NearbyStation[], number | null>({
    source: () => this.results(),
    computation: (results, previous) =>
      previous && results.some((r) => r.station.id === previous.value) ? previous.value : null,
  });

  /**
   * The part of the map the user has moved to. While set, the list follows the
   * map instead of the circle around the starting point; a new place or radius
   * goes back to the circle.
   */
  protected readonly area = linkedSignal<unknown, Area | null>({
    source: () => [this.location.state(), this.radius()],
    computation: () => null,
  });
  /** Bumped to frame the starting circle again on the map. */
  protected readonly framing = signal(0);

  protected readonly cityQuery = signal('');
  protected readonly cityError = signal('');

  private readonly priceKey = computed<PriceKey>(() => `${this.fuel()}:${this.service()}`);

  protected readonly results = computed(() => {
    const state = this.location.state();
    if (state.status !== 'located' || !this.store.dataset.hasValue()) return [];
    const area = this.area();
    return area
      ? findInArea(this.store.stations(), area, state.coords, this.priceKey())
      : findNearby(this.store.stations(), state.coords, this.radiusKm(), this.priceKey());
  });

  protected readonly best = computed(() => this.results()[0] ?? null);
  protected readonly rest = computed(() => this.results().slice(1, this.visible()));
  protected readonly hasMore = computed(() => this.results().length > this.visible());
  /** What the map card shows on small screens: the chosen station, or the cheapest. */
  protected readonly focus = computed(() => this.results().find((r) => r.station.id === this.selected()) ?? this.best());

  protected readonly heading = computed(() => {
    const n = this.results().length;
    const where = this.area() ? 'nella zona della mappa' : `entro ${this.radiusKm()} km`;
    return `${n} ${n === 1 ? 'distributore' : 'distributori'} ${where}`;
  });

  protected readonly summary = computed(() => {
    const fuel = FUELS.find((f) => f.value === this.fuel())!.label;
    return `${fuel} ${this.service()}, prezzi in vigore alle 8 del ${formatDay(this.store.extractedOn())}`;
  });

  protected readonly distance = formatDistance;

  constructor() {
    const query = matchMedia(WIDE);
    const onChange = () => this.wide.set(query.matches);
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));

    // A pin chosen on the map is revealed in the list next to it.
    effect(() => {
      const id = this.selected();
      if (id === null || !this.wide()) return;
      const index = this.results().findIndex((r) => r.station.id === id);
      if (index >= untracked(this.visible)) this.visible.set(index + 1);
      queueMicrotask(() =>
        document.getElementById(`station-${id}`)?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }),
      );
    });
  }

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

  protected backToStart(): void {
    this.area.set(null);
    this.framing.update((n) => n + 1);
  }

  protected widen(): void {
    const next = this.nextRadius();
    if (next) this.radius.set(next.value);
  }

  protected showMore(): void {
    this.visible.update((n) => n + PAGE);
  }

  protected toggle(id: number): void {
    this.selected.update((current) => (current === id ? null : id));
  }

  protected cents(deltaMilli: number): string {
    return `+${(deltaMilli / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 })} cent`;
  }

  protected rowLabel(item: NearbyStation): string {
    const parts = [this.title(item), this.distance(item.distanceKm), priceLabel(item.priceMilli)];
    if (item.deltaMilli > 0) parts.push(`${this.cents(item.deltaMilli)} rispetto al più economico`);
    if (item.stale) parts.push(`prezzo del ${this.updatedOn(item)}`);
    return parts.join(', ');
  }

  protected title(item: NearbyStation): string {
    const brand = item.station.brand === 'Pompe Bianche' ? 'Pompa bianca' : item.station.brand;
    return `${brand}, ${cleanAddress(item.station.address)}, ${titleCase(item.station.city)}`;
  }

  protected updatedOn(item: NearbyStation): string {
    if (item.ageDays === 0) return formatDay(this.store.extractedOn());
    return formatDay(daysBefore(this.store.extractedOn(), item.ageDays));
  }

  /** Opens the navigator people already use: Apple Maps on Apple devices, Google Maps elsewhere. */
  protected directions(item: NearbyStation): string {
    const { lat, lon } = item.station;
    const apple = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
    return apple
      ? `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=d`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`;
  }
}

function reducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
