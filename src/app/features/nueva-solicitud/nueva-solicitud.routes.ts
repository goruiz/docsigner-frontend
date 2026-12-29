import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';
import { NuevaSolicitudPageComponent } from './pages/nueva-solicitud-page.component';

export const NUEVA_SOLICITUD_ROUTES: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [{ path: '', component: NuevaSolicitudPageComponent }],
  },
];
