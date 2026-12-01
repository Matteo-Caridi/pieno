import { Injectable, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Dataset } from './station';

@Injectable({ providedIn: 'root' })
export class StationsStore {
  readonly dataset = httpResource<Dataset>(() => 'data/stations.json');

  readonly stations = computed(() => (this.dataset.hasValue() ? this.dataset.value().stations : []));
  readonly extractedOn = computed(() => (this.dataset.hasValue() ? this.dataset.value().extractedOn : ''));

  /** Unique municipality names, title-cased, for the place search. */
  readonly cities = computed(() => {
    const names = new Set(this.stations().map((s) => s.city));
    return [...names].map(titleCase).sort((a, b) => a.localeCompare(b, 'it'));
  });
}

function titleCase(value: string): string {
  return value.toLocaleLowerCase('it-IT').replace(/(^|[\s'-])(\p{L})/gu, (_, sep, ch) => sep + ch.toLocaleUpperCase('it-IT'));
}
