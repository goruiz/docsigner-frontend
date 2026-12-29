import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Exige sesión; si no la hay, envía al login recordando a dónde se quería ir. */
export const sesionGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).token
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

/** Como `sesionGuard`, y además obliga a cambiar primero una contraseña temporal. */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const sesion = sesionGuard(route, state);
  if (sesion !== true || !auth.debeCambiarContrasena) return sesion;
  return router.createUrlTree(['/cambiar-contrasena'], { queryParams: { returnUrl: state.url } });
};

/** Con sesión abierta no tiene sentido ver el login. */
export const invitadoGuard: CanActivateFn = () =>
  inject(AuthService).token ? inject(Router).createUrlTree(['/']) : true;
