import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { priceLabel, splitPrice } from './format-price';

export type PriceTagTone = 'sign' | 'best' | 'plain';
export type PriceTagSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'pn-price-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'img',
    '[attr.aria-label]': 'label()',
    '[class]': "'pn-price-tag pn-price-tag--' + tone() + ' pn-price-tag--' + size()",
  },
  template: `
    <span class="digits" aria-hidden="true">{{ parts().main }}<span class="last">{{ parts().last }}</span></span>
    @if (unit()) {
      <span class="unit" aria-hidden="true">{{ unit() }}</span>
    }
  `,
  styleUrl: './price-tag.scss',
})
export class PriceTag {
  /** Price in thousandths of a euro, as published by the ministry. */
  readonly milli = input.required<number>();
  readonly tone = input<PriceTagTone>('plain');
  readonly size = input<PriceTagSize>('md');
  readonly unit = input<string>('');

  protected readonly parts = computed(() => splitPrice(this.milli()));
  protected readonly label = computed(() => priceLabel(this.milli()) + (this.unit() ? ` ${this.unit().replace('€/', 'al ')}` : ''));
}
