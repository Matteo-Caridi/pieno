import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Pieno, il carburante più economico vicino a te', loadComponent: () => import('./finder/finder').then((m) => m.Finder) },
  { path: 'privacy', title: 'Privacy, Pieno', loadComponent: () => import('./privacy/privacy').then((m) => m.Privacy) },
  { path: '**', redirectTo: '' },
];
