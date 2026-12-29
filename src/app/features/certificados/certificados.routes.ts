import { Routes } from '@angular/router';
import { AdminAreaComponent } from '../../shared/ui/admin-area.component';
import { CertificadosPageComponent } from './pages/certificados-page.component';

export const CERTIFICADOS_ROUTES: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [{ path: '', component: CertificadosPageComponent }],
  },
];
