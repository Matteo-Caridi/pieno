import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Source attribution required by the IODL 2.0 licence, plus the privacy link. */
@Component({
  selector: 'pn-colophon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer>
      <p>Prezzi ufficiali comunicati dai gestori al Ministero delle Imprese e del Made in Italy, licenza IODL 2.0.</p>
      <a routerLink="/privacy">Privacy</a>
    </footer>
  `,
  styles: `
    footer {
      display: flex;
      flex-wrap: wrap;
      gap: var(--pn-space-2) var(--pn-space-4);
      justify-content: space-between;
      padding: var(--pn-space-6) 0 max(env(safe-area-inset-bottom), var(--pn-space-4));
      color: var(--pn-color-text-muted);
      font-size: 0.875rem;
    }
  `,
})
export class Colophon {}
