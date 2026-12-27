import { Routes } from '@angular/router';
import { authGuard, invitadoGuard } from './core/auth/auth.guard';
import { ShellComponent } from './layout/shell.component';

/** Rutas conservadas del portal de origen para mantener las URL existentes. */
export const routes: Routes = [
  // Página pública de firma: fuera del shell de administración y sin verificación de permisos.
  {
    path: 'firmar/:guid',
    title: 'Firmar documento | DocSigner',
    loadChildren: () => import('./features/firma/firma.routes').then((m) => m.FIRMA_ROUTES),
  },
  {
    path: 'login',
    title: 'Iniciar sesión | DocSigner',
    canActivate: [invitadoGuard],
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'visualizador-solicitudes-docsigner' },
      {
        path: 'visualizador-solicitudes-docsigner',
        title: 'Consulta de Solicitudes | DocSigner',
        loadChildren: () =>
          import('./features/solicitudes/solicitudes.routes').then((m) => m.SOLICITUDES_ROUTES),
      },
      {
        path: 'nueva-solicitud-docsigner',
        title: 'Nueva solicitud | DocSigner',
        loadChildren: () =>
          import('./features/nueva-solicitud/nueva-solicitud.routes').then(
            (m) => m.NUEVA_SOLICITUD_ROUTES,
          ),
      },
      {
        path: 'gestion-usuarios-entidad-docsigner',
        title: 'Usuarios Entidad | DocSigner',
        loadChildren: () =>
          import('./features/usuarios-entidad/usuarios-entidad.routes').then(
            (m) => m.USUARIOS_ENTIDAD_ROUTES,
          ),
      },
      {
        path: 'gestion-grupos-docsigner',
        title: 'Grupos | DocSigner',
        loadChildren: () => import('./features/grupos/grupos.routes').then((m) => m.GRUPOS_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
