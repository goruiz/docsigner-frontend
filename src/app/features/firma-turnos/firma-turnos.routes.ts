import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';
import { TurnosDetallePageComponent } from './pages/turnos-detalle-page.component';
import { TurnosNuevoPageComponent } from './pages/turnos-nuevo-page.component';
import { TurnosPageComponent } from './pages/turnos-page.component';
import { TurnosUsuarioPageComponent } from './pages/turnos-usuario-page.component';

export const FIRMA_TURNOS_ROUTES: Routes = [
  { path: '', component: TurnosPageComponent },
  { path: 'nuevo', component: TurnosNuevoPageComponent },
  { path: 'envios/:id', component: TurnosDetallePageComponent },
  {
    path: 'usuarios/:usuarioId',
    component: AdminAreaComponent,
    children: [{ path: '', component: TurnosUsuarioPageComponent }],
  },
];
