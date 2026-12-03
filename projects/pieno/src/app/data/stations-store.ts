import { Injectable, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { PackedDataset, unpackDataset } from './station';
import { titleCase } from './text';

/** One collator for the whole list: `localeCompare` would build a new one per comparison. */
const collator = new Intl.Collator('it');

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
    return [...names].map(titleCase).sort(collator.compare);
  });
}
