import { Routes } from '@angular/router';
import { authGuard, invitadoGuard, sesionGuard } from './core/auth/auth.guard';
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
    path: 'olvide-contrasena',
    title: 'Olvidé mi contraseña | DocSigner',
    canActivate: [invitadoGuard],
    loadComponent: () =>
      import('./features/auth/olvide-contrasena-page.component').then(
        (m) => m.OlvideContrasenaPageComponent,
      ),
  },
  // Sin guard: el enlace del correo debe abrir aunque haya otra sesión en el navegador.
  {
    path: 'restablecer-contrasena',
    title: 'Restablecer contraseña | DocSigner',
    loadComponent: () =>
      import('./features/auth/restablecer-contrasena-page.component').then(
        (m) => m.RestablecerContrasenaPageComponent,
      ),
  },
  {
    path: 'cambiar-contrasena',
    title: 'Cambiar contraseña | DocSigner',
    canActivate: [sesionGuard],
    loadComponent: () =>
      import('./features/auth/cambiar-contrasena-page.component').then(
        (m) => m.CambiarContrasenaPageComponent,
      ),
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
        path: 'gestion-entidades-docsigner',
        title: 'Entidades | DocSigner',
        loadChildren: () =>
          import('./features/entidades/entidades.routes').then((m) => m.ENTIDADES_ROUTES),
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
        path: 'solicitudes-turnos-docsigner',
        title: 'Firma por turnos | DocSigner',
        loadChildren: () =>
          import('./features/firma-turnos/firma-turnos.routes').then((m) => m.FIRMA_TURNOS_ROUTES),
      },
      {
        path: 'gestion-certificados-docsigner',
        title: 'Certificados de la empresa | DocSigner',
        loadChildren: () =>
          import('./features/certificados/certificados.routes').then((m) => m.CERTIFICADOS_ROUTES),
      },
      {
        path: 'gestion-usuarios',
        title: 'Administración de usuarios | DocSigner',
        loadChildren: () =>
          import('./features/usuarios-entidad/usuarios-entidad.routes').then(
            (m) => m.USUARIOS_ENTIDAD_ROUTES,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
