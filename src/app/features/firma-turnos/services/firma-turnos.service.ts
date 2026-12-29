import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NativeApiClient } from '../../../core/api/api-client';
import { CrearTurnosPeticion, PaginaTurnos } from '../models/firma-turnos.models';

/** Firma por turnos (`/api/docsigner/firma-turnos`, solo administradores). */
@Injectable({ providedIn: 'root' })
export class FirmaTurnosService {
  private readonly api = inject(NativeApiClient);

  listar(pagina: number, tamanoPagina: number): Observable<PaginaTurnos> {
    return this.api.get<PaginaTurnos>(`firma-turnos?pagina=${pagina}&tamanoPagina=${tamanoPagina}`);
  }

  crear(peticion: CrearTurnosPeticion): Observable<{ id: string }> {
    return this.api.post<{ id: string }>('firma-turnos', peticion);
  }

  /** Reenvía el correo a quien tiene el turno o, si ya firmaron todos, completa el envío. */
  reenviar(id: string): Observable<void> {
    return this.api.post<void>(`firma-turnos/${id}/reenviar`, {});
  }
}
