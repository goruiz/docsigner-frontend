import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { NativeApiClient } from '../api/api-client';
import { CurrentUserService, USER_STORAGE_KEY } from '../user/current-user.service';

/** Clave de localStorage donde se guarda el token de acceso. */
export const TOKEN_STORAGE_KEY = 'docsigner.token';

export interface UsuarioSesion {
  id: number;
  email: string;
  nombres: string;
  apellidos: string;
  rol: string;
  /** La contraseña es temporal: hasta cambiarla solo se puede ver esa pantalla. */
  debeCambiarContrasena?: boolean;
}

/** Opción de menú del perfil (`auth/menu`). */
export interface MenuSesion {
  descripcion: string;
  icono: string;
  ruta: string;
}

export interface RespuestaLogin {
  token: string;
  expiraEn: string;
  usuario: UsuarioSesion;
}

/** Sesión del portal: inicia, conserva el token y la cierra. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(NativeApiClient);
  private readonly currentUser = inject(CurrentUserService);

  /** Token vigente, o `null` si no hay sesión o ya expiró. Se lee siempre de localStorage. */
  get token(): string | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return null;
    if (estaVigente(token)) return token;
    this.logout();
    return null;
  }

  get debeCambiarContrasena(): boolean {
    try {
      const usuario = JSON.parse(
        localStorage.getItem(USER_STORAGE_KEY) ?? 'null',
      ) as UsuarioSesion | null;
      return usuario?.debeCambiarContrasena === true;
    } catch {
      return false;
    }
  }

  login(email: string, contrasena: string): Observable<UsuarioSesion> {
    return this.abrirSesion(this.api.post<RespuestaLogin>('auth/login', { email, contrasena }));
  }

  /** Cambia la contraseña propia; el backend devuelve un token nuevo y el anterior deja de valer. */
  cambiarContrasena(contrasenaActual: string, contrasenaNueva: string): Observable<UsuarioSesion> {
    return this.abrirSesion(
      this.api.post<RespuestaLogin>('auth/cambiar-contrasena', {
        contrasenaActual,
        contrasenaNueva,
      }),
    );
  }

  olvideContrasena(email: string): Observable<{ mensaje: string }> {
    return this.api.post<{ mensaje: string }>('auth/olvide-contrasena', { email });
  }

  restablecerContrasena(token: string, contrasenaNueva: string): Observable<{ mensaje: string }> {
    return this.api.post<{ mensaje: string }>('auth/restablecer-contrasena', {
      token,
      contrasenaNueva,
    });
  }

  /** Opciones de menú que corresponden al perfil de la sesión. */
  menu(): Observable<MenuSesion[]> {
    return this.api.get<MenuSesion[]>('auth/menu');
  }

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this.currentUser.setUser(null);
  }

  private abrirSesion(respuesta: Observable<RespuestaLogin>): Observable<UsuarioSesion> {
    return respuesta.pipe(
      tap(({ token, usuario }) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(usuario));
        this.currentUser.setUser(null);
      }),
      map(({ usuario }) => usuario),
    );
  }
}

/**
 * Comprueba la fecha `exp` del JWT. La firma la valida el backend: esto solo evita mostrar
 * pantallas con una sesión que ya se sabe caducada.
 */
function estaVigente(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return typeof exp === 'number' && exp * 1000 > Date.now();
  } catch {
    return false;
  }
}
