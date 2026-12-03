import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Button, splitPrice, priceLabel } from '@pieno/design-system';
import type { Map as MapLibreMap, Marker } from 'maplibre-gl';
import { boundingBox } from '../data/geo';
import { Area, NearbyStation } from '../data/nearby';
import { Coordinates } from '../data/station';
import { Theme } from '../preferences/theme';
import { Preferences } from '../preferences/preferences';

const STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};
/** Past this many points the map turns into noise; the cheapest ones are the ones that matter. */
export const MAX_PINS = 150;
/** Only the cheapest stations carry their price on the map; the others are dots until chosen. */
export const LABELLED_PINS = 10;

type Status = 'idle' | 'loading' | 'ready' | 'error';
type MapLibre = typeof import('maplibre-gl');

let library: Promise<MapLibre> | null = null;

/** Loads the map library, its stylesheet and its worker only when the map is shown. */
function loadLibrary(): Promise<MapLibre> {
  library ??= import('maplibre-gl').then((lib) => {
    const base = new URL('vendor/maplibre/', document.baseURI).href;
    lib.setWorkerUrl(`${base}maplibre-gl-worker.mjs`);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `${base}maplibre-gl.css`;
    document.head.append(link);
    return lib;
  });
  library.catch(() => (library = null));
  return library;
}

@Component({
  selector: 'pn-station-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Pins are created outside Angular templates, so their styles cannot be scoped.
  encapsulation: ViewEncapsulation.None,
  imports: [Button],
  templateUrl: './station-map.html',
  styleUrl: './station-map.scss',
})
export class StationMap {
  readonly center = input.required<Coordinates>();
  readonly radiusKm = input.required<number>();
  readonly results = input.required<readonly NearbyStation[]>();
  /** Shows a dot at the centre when it is the user's own position. */
  readonly showOrigin = input(false);
  readonly selected = model<number | null>(null);
  /** Changing this number frames the search area again, e.g. after leaving a panned view. */
  readonly framing = input(0);
  /** The area on screen after the user pans or zooms (never after a programmatic move). */
  readonly areaChange = output<Area>();

  protected readonly preferences = inject(Preferences);
  private readonly theme = inject(Theme);
  protected readonly status = signal<Status>('idle');
  protected readonly maxPins = MAX_PINS;

  private readonly canvas = viewChild<ElementRef<HTMLElement>>('canvas');
  private map: MapLibreMap | null = null;
  private lib: MapLibre | null = null;
  private markers = new Map<number, Marker>();
  private origin: Marker | null = null;
  /** True while the app stops a drag that is still gliding: that stop is not the user's choice. */
  private stopping = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Restyle the map when the theme changes, from the system or from the button.
    effect(() => {
      const dark = this.theme.dark();
      this.map?.setStyle(dark ? STYLES.dark : STYLES.light);
    });
    destroyRef.onDestroy(() => {
      this.map?.remove();
      this.map = null;
    });

    // The canvas exists only while the map is allowed: build the map when it
    // appears, tear it down when it goes, so turning the map back on starts fresh.
    effect(() => {
      const element = this.canvas()?.nativeElement;
      untracked(() => {
        if (!element) this.teardown();
        else if (this.map?.getContainer() !== element) {
          this.teardown();
          void this.init(element);
        }
      });
    });

    // A new place or radius frames the whole search area.
    effect(() => {
      const center = this.center();
      const radius = this.radiusKm();
      this.framing();
      if (this.status() === 'ready') untracked(() => this.frame(center, radius));
    });

    effect(() => {
      const results = this.results();
      const selected = this.selected();
      const showOrigin = this.showOrigin();
      if (this.status() === 'ready') untracked(() => this.drawPins(results, selected, showOrigin));
    });

    // Bring a station chosen from the list into view.
    effect(() => {
      const id = this.selected();
      if (this.status() !== 'ready' || id === null) return;
      untracked(() => {
        const item = this.results().find((r) => r.station.id === id);
        if (!item || !this.map) return;
        const point: [number, number] = [item.station.lon, item.station.lat];
        if (!this.map.getBounds().contains(point))
          this.map.easeTo({ center: point, duration: reducedMotion() ? 0 : 400 });
      });
    });
  }

  protected retry(): void {
    this.teardown();
    const element = this.canvas()?.nativeElement;
    if (element) void this.init(element);
  }

  private teardown(): void {
    this.map?.remove();
    this.map = null;
    // Markers belonged to the removed map: drop them so the next one draws its own.
    this.markers.clear();
    this.origin = null;
    this.status.set('idle');
  }

  private async init(element: HTMLElement): Promise<void> {
    this.status.set('loading');
    try {
      this.lib = await loadLibrary();
    } catch {
      this.status.set('error');
      return;
    }
    // The map may have been turned off while the library was loading.
    if (!element.isConnected || this.canvas()?.nativeElement !== element) {
      this.status.set('idle');
      return;
    }
    const box = boundingBox(this.center(), this.radiusKm());
    const map = new this.lib.Map({
      container: element,
      style: this.theme.dark() ? STYLES.dark : STYLES.light,
      bounds: [box.minLon, box.minLat, box.maxLon, box.maxLat],
      fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      cooperativeGestures: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new this.lib.NavigationControl({ showCompass: false }), 'top-right');
    this.map = map;
    map.once('load', () => this.status.set('ready'));
    map.on('moveend', (event) => {
      if (!event.originalEvent || this.stopping) return;
      const bounds = map.getBounds();
      this.areaChange.emit({
        minLat: bounds.getSouth(),
        maxLat: bounds.getNorth(),
        minLon: bounds.getWest(),
        maxLon: bounds.getEast(),
      });
    });
    map.on('error', () => {
      if (this.status() === 'loading') this.status.set('error');
    });
  }

  private frame(center: Coordinates, radiusKm: number): void {
    const box = boundingBox(center, radiusKm);
    this.stopping = true;
    this.map?.stop();
    this.stopping = false;
    this.map?.fitBounds([box.minLon, box.minLat, box.maxLon, box.maxLat], {
      padding: 24,
      duration: reducedMotion() ? 0 : 500,
    });
  }

  private drawPins(
    results: readonly NearbyStation[],
    selected: number | null,
    showOrigin: boolean,
  ): void {
    const map = this.map;
    const lib = this.lib;
    if (!map || !lib) return;

    const shown = results.slice(0, MAX_PINS);
    const extra = results.find((r) => r.station.id === selected && !shown.includes(r));
    if (extra) shown.push(extra);
    const keep = new Set(shown.map((r) => r.station.id));

    for (const [id, marker] of this.markers) {
      if (!keep.has(id)) {
        marker.remove();
        this.markers.delete(id);
      }
    }

    shown.forEach((item, index) => {
      const id = item.station.id;
      let marker = this.markers.get(id);
      if (!marker) {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = 'pn-pin';
        // The list next to the map offers the same stations to the keyboard.
        element.tabIndex = -1;
        element.addEventListener('click', (event) => {
          event.stopPropagation();
          this.selected.set(id);
        });
        marker = new lib.Marker({ element, anchor: 'bottom' })
          .setLngLat([item.station.lon, item.station.lat])
          .addTo(map);
        this.markers.set(id, marker);
      }
      const element = marker.getElement();
      const labelled = index < LABELLED_PINS || id === selected || item.deltaMilli === 0;
      const { main, last } = splitPrice(item.priceMilli);
      element.innerHTML = labelled ? `${main}<span class="pn-pin__last">${last}</span>` : '';
      element.classList.toggle('pn-pin--dot', !labelled);
      // Dots sit on the station itself; labelled pins point at it from above.
      marker.setOffset(labelled ? [0, 0] : [0, 7]);
      element.setAttribute('aria-label', `${item.station.brand}, ${priceLabel(item.priceMilli)}`);
      element.classList.toggle('pn-pin--best', item.deltaMilli === 0);
      element.classList.toggle('pn-pin--selected', id === selected);
      // Cheaper pins sit on top; the selected one above everything.
      element.style.zIndex = String(
        id === selected ? 1000 : (labelled ? MAX_PINS : 0) + MAX_PINS - index,
      );
    });

    if (showOrigin) {
      if (!this.origin) {
        const dot = document.createElement('span');
        dot.className = 'pn-origin';
        dot.setAttribute('aria-hidden', 'true');
        this.origin = new lib.Marker({ element: dot });
      }
      this.origin.setLngLat([this.center().lon, this.center().lat]).addTo(map);
    } else {
      this.origin?.remove();
    }
  }
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
