import { Injectable, inject, signal } from '@angular/core';
import { APP_CONFIG } from '../config/app-config';

/** Usuario actual de la aplicación. */
export interface CurrentUser {
  email: string;
  nombres?: string;
  apellidos?: string;
}

/** Clave de localStorage donde la sesión publica el usuario. */
export const USER_STORAGE_KEY = 'usuarioDocSigner';

/**
 * Proveedor del usuario actual (única fuente de identidad de la aplicación).
 *
 * El email se resuelve, en este orden:
 *  1. Un usuario fijado con `setUser()`.
 *  2. localStorage, clave `usuarioDocSigner` (JSON con al menos `email`).
 *  3. `environment.currentUserEmail` (vacío en los entornos reales).
 *
 * `AuthService` escribe la clave `usuarioDocSigner` al iniciar sesión y la borra al cerrarla.
 */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly config = inject(APP_CONFIG);
  private readonly explicitUser = signal<CurrentUser | null>(null);

  /** Usuario actual o `null` si no hay email disponible (se evalúa en cada lectura). */
  get user(): CurrentUser | null {
    return this.explicitUser() ?? this.resolveFallback();
  }

  setUser(user: CurrentUser | null): void {
    this.explicitUser.set(user);
  }

  /** Email del usuario actual, o cadena vacía si no hay sesión. */
  get email(): string {
    return this.user?.email ?? '';
  }

  private resolveFallback(): CurrentUser | null {
    const stored = this.readStoredUser();
    if (stored?.email) return stored;
    const email = this.config.currentUserEmail?.trim();
    return email ? { email } : null;
  }

  private readStoredUser(): CurrentUser | null {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof (parsed as CurrentUser).email === 'string'
      ) {
        return parsed as CurrentUser;
      }
      return null;
    } catch {
      return null;
    }
  }
}
