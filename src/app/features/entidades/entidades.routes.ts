import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';

export const ENTIDADES_ROUTES: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/entidades-page.component').then((m) => m.EntidadesPageComponent),
      },
    ],
  },
];
