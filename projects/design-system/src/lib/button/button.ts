import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Button applied as an attribute on a native <button> or <a>,
 * so keyboard handling, form submission and semantics stay native.
 *
 * <button pnButton variant="primary">Save</button>
 */
@Component({
  selector: 'button[pnButton], a[pnButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'pn-button',
    '[class]': 'hostClasses()',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span class="pn-button__spinner" aria-hidden="true"></span>
    }
    <span class="pn-button__label"><ng-content /></span>
  `,
  styleUrl: './button.scss',
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  /** Keeps the button focusable but blocks repeated actions while work is in progress. */
  readonly loading = input(false, { transform: booleanAttribute });
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly hostClasses = computed(() =>
    [
      'pn-button',
      `pn-button--${this.variant()}`,
      `pn-button--${this.size()}`,
      this.loading() ? 'is-loading' : '',
      this.block() ? 'pn-button--block' : '',
    ].join(' '),
  );
}
