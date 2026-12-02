import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'menu' },
  { path: 'menu', title: 'Menú · Cafetería TSIC', loadComponent: () => import('./menu/menu').then((m) => m.Menu) },
  { path: 'barra', title: 'Barra · Cafetería TSIC', loadComponent: () => import('./barra/barra').then((m) => m.Barra) },
  {
    path: 'productos',
    title: 'Productos · Cafetería TSIC',
    loadComponent: () => import('./productos/productos').then((m) => m.Productos),
  },
  { path: '**', redirectTo: 'menu' },
];
