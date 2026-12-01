import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Button applied as an attribute on a native <button> or <a>,
 * so keyboard handling, form submission and semantics stay native.
 *
 * <button cuiButton variant="primary">Save</button>
 */
@Component({
  selector: 'button[cuiButton], a[cuiButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cui-button',
    '[class]': 'hostClasses()',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span class="cui-button__spinner" aria-hidden="true"></span>
    }
    <span class="cui-button__label"><ng-content /></span>
  `,
  styleUrl: './button.scss',
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  /** Keeps the button focusable but blocks repeated actions while work is in progress. */
  readonly loading = input(false);
  readonly block = input(false);

  protected readonly hostClasses = computed(() =>
    [
      'cui-button',
      `cui-button--${this.variant()}`,
      `cui-button--${this.size()}`,
      this.loading() ? 'is-loading' : '',
      this.block() ? 'cui-button--block' : '',
    ].join(' '),
  );
}
