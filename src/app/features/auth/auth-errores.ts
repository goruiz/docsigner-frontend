import { toApiError } from '../../core/api/api-error';

/** Mensaje de un fallo en las pantallas de acceso: sin conexión, el del servidor o el de respaldo. */
export function mensajeFalloAcceso(error: unknown, respaldo: string): string {
  const { status, serverMessage } = toApiError(error);
  return status === 0
    ? 'No se pudo conectar con el servidor. Inténtelo de nuevo.'
    : (serverMessage ?? respaldo);
}
