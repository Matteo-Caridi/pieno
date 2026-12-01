import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

let nextId = 0;

/**
 * Single-choice control built on native radio inputs: arrow-key navigation,
 * form semantics and screen reader announcements come from the platform.
 */
@Component({
  selector: 'pn-segmented-control',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.pn-segmented--fill]': 'fill()' },
  template: `
    <fieldset>
      <legend class="visually-hidden">{{ legend() }}</legend>
      @for (option of options(); track option.value) {
        <label [class.is-selected]="option.value === value()">
          <input
            type="radio"
            [name]="name"
            [value]="option.value"
            [checked]="option.value === value()"
            (change)="value.set(option.value)"
          />
          {{ option.label }}
        </label>
      }
    </fieldset>
  `,
  styleUrl: './segmented-control.scss',
})
export class SegmentedControl<T extends string> {
  readonly options = input.required<readonly SegmentOption<T>[]>();
  readonly legend = input.required<string>();
  readonly value = model.required<T>();
  /** Options share the full width in equal columns, wrapping only when the text is enlarged. */
  readonly fill = input(false, { transform: booleanAttribute });
  protected readonly name = `pn-segmented-${nextId++}`;
}
