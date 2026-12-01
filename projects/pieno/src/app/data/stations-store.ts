import { Injectable, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { PackedDataset, unpackDataset } from './station';
import { titleCase } from './text';

@Injectable({ providedIn: 'root' })
export class StationsStore {
  readonly dataset = httpResource(() => 'data/stations.json', {
    parse: (raw) => unpackDataset(raw as PackedDataset),
  });

  readonly stations = computed(() => (this.dataset.hasValue() ? this.dataset.value().stations : []));
  readonly extractedOn = computed(() => (this.dataset.hasValue() ? this.dataset.value().extractedOn : ''));

  /** Unique municipality names, title-cased, for the place search. */
  readonly cities = computed(() => {
    const names = new Set(this.stations().map((s) => s.city));
    return [...names].map(titleCase).sort((a, b) => a.localeCompare(b, 'it'));
  });
}
