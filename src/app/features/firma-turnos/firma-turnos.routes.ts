import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';
import { TurnosNuevoPageComponent } from './pages/turnos-nuevo-page.component';
import { TurnosPageComponent } from './pages/turnos-page.component';

export const FIRMA_TURNOS_ROUTES: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [
      { path: '', component: TurnosPageComponent },
      { path: 'nuevo', component: TurnosNuevoPageComponent },
    ],
  },
];
