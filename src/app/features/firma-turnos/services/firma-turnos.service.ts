import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NativeApiClient } from '../../../core/api/api-client';
import {
  CrearTurnosPeticion,
  EnvioTurnos,
  Pagina,
  PaginaEnvios,
  UsuarioFirmaMasiva,
} from '../models/firma-turnos.models';

/**
 * Firma masiva (`/api/docsigner/firma-turnos`). Cada usuario ve sus envíos; el administrador, los de
 * todos (lo decide el backend según la sesión).
 */
@Injectable({ providedIn: 'root' })
export class FirmaTurnosService {
  private readonly api = inject(NativeApiClient);

  /** Solo administradores. */
  usuarios(pagina: number, tamanoPagina: number): Observable<Pagina<UsuarioFirmaMasiva>> {
    return this.api.get<Pagina<UsuarioFirmaMasiva>>(
      `firma-turnos/usuarios?pagina=${pagina}&tamanoPagina=${tamanoPagina}`,
    );
  }

  /** Sin `usuarioId`, los envíos del usuario de la sesión. */
  listar(
    pagina: number,
    tamanoPagina: number,
    usuarioId?: number | null,
  ): Observable<PaginaEnvios> {
    const usuario = usuarioId ? `usuarioId=${usuarioId}&` : '';
    return this.api.get<PaginaEnvios>(
      `firma-turnos?${usuario}pagina=${pagina}&tamanoPagina=${tamanoPagina}`,
    );
  }

  obtener(id: string): Observable<EnvioTurnos> {
    return this.api.get<EnvioTurnos>(`firma-turnos/${id}`);
  }

  /** PDF finales en Base64. */
  documentos(id: string): Observable<string[]> {
    return this.api.get<string[]>(`firma-turnos/${id}/documentos`);
  }

  crear(peticion: CrearTurnosPeticion): Observable<{ id: string }> {
    return this.api.post<{ id: string }>('firma-turnos', peticion);
  }

  /** Reenvía el correo a quien tiene el turno o, si ya firmaron todos, completa el envío. */
  reenviar(id: string): Observable<void> {
    return this.api.post<void>(`firma-turnos/${id}/reenviar`, {});
  }
}
