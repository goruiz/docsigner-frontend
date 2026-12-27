import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { AuthService } from './auth.service';

/**
 * Añade `Authorization: Bearer` a las llamadas a la API propia (nunca a terceros) y, si el backend
 * rechaza la sesión (401), la cierra y lleva al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(APP_CONFIG);
  const auth = inject(AuthService);
  const router = inject(Router);

  const esApiPropia = [config.apiBaseUrl, config.apiNativaBaseUrl].some((base) =>
    req.url.startsWith(`${base.replace(/\/+$/, '')}/`),
  );
  const token = esApiPropia ? auth.token : null;
  if (!token) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: unknown) => {
      // La página pública de firma no depende de la sesión del portal.
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.logout();
        if (!router.url.startsWith('/firmar/')) {
          void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        }
      }
      return throwError(() => error);
    }),
  );
};
