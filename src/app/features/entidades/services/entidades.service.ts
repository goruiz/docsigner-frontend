import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import { ApiResponse, Catalogo, PagedResponse } from '../../../shared/models/api.models';

/** Con qué puede firmar el cliente en la página pública. */
export type MetodoFirma = 'Proveedor' | 'CertificadoP12' | 'Ambos';

/** Entidad de firma (`Entidad/GetByFilters` y `Entidad/GetById`). */
export interface Entidad {
  id: string;
  aplicacionId: string;
  aplicacion?: string | null;
  descripcion: string;
  mesesVigencia: number;
  requiereOtp: boolean;
  metodoFirma: MetodoFirma;
  posicionFirma: string | null;
  clase: number;
  subClase: number;
  subirGestorDocumental: boolean;
  tipoDocumento: string | null;
  tipoDocumentoEnvio: number;
  textoContenido: string | null;
  textoAceptacion: string | null;
  textoRechazo: string | null;
  textoExpirado: string | null;
  textoRecordatorio: string | null;
  /** Las del sistema no se pueden eliminar. */
  esDelSistema?: boolean;
}

/** Cuerpo de `Entidad/Crear` y `Entidad/Actualizar` (el `id` solo al actualizar). */
export type EntidadGuardar = Omit<Entidad, 'id' | 'aplicacion' | 'esDelSistema'> & { id?: string };

/** Administración de entidades (solo administradores). */
@Injectable({ providedIn: 'root' })
export class EntidadesService {
  private readonly api = inject(ApiClient);

  getByFilters(
    page: number,
    pageSize: number,
    descripcion?: string,
  ): Observable<PagedResponse<Entidad>> {
    return this.api.post<PagedResponse<Entidad>>('Entidad/GetByFilters', {
      page,
      pageSize,
      descripcion,
    });
  }

  getById(id: string): Observable<ApiResponse<Entidad>> {
    return this.api.get<ApiResponse<Entidad>>('Entidad/GetById', { id });
  }

  getAplicaciones(): Observable<ApiResponse<Catalogo[]>> {
    return this.api.get<ApiResponse<Catalogo[]>>('Entidad/Aplicaciones');
  }

  guardar(entidad: EntidadGuardar): Observable<ApiResponse<unknown>> {
    return entidad.id
      ? this.api.put<ApiResponse<unknown>>('Entidad/Actualizar', entidad)
      : this.api.post<ApiResponse<unknown>>('Entidad/Crear', entidad);
  }

  eliminar(id: string): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>('Entidad/Eliminar', { id });
  }
}
