import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Colophon } from '../colophon/colophon';

@Component({
  selector: 'pn-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Colophon],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss',
})
export class Privacy {}
