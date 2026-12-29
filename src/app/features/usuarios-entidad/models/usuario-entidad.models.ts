import { ApiResponse, PagedResponse } from '../../../shared/models/api.models';

export interface PermisoVisualizacion {
  id: number;
  descripcion: string;
}

/** Usuario con permiso de visualización (`UsuarioEntidad/GetByFilters`). */
export interface UsuarioEntidad {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  permisoVisualizacionId: number;
  permisoVisualizacion?: PermisoVisualizacion | null;
  estaActivo: boolean;
}

/** Filtros de `UsuarioEntidad/GetByFilters` (junto a `page` y `pageSize`). */
export interface UsuarioEntidadFiltros {
  nombres?: string;
  apellidos?: string;
  email?: string;
  estaActivo?: boolean;
}

/** Cuerpo de `UsuarioEntidad/Crear`. */
export interface UsuarioEntidadCrear {
  nombres: string;
  apellidos: string;
  email: string;
  /** Obligatoria al crear; al actualizar solo viaja si se quiere cambiar. */
  contrasena?: string;
  permisoVisualizacionId: number;
  estaActivo: boolean;
}

/** Cuerpo de `UsuarioEntidad/Actualizar`: `id` más solo los campos modificados. */
export type UsuarioEntidadActualizar = Partial<UsuarioEntidadCrear> & { id: number };

export type UsuarioEntidadPagedResponse = PagedResponse<UsuarioEntidad>;
export type UsuarioEntidadResponse = ApiResponse<UsuarioEntidad>;
export type PermisosVisualizacionResponse = ApiResponse<PermisoVisualizacion[]>;

export type Situacion = 'Firmada' | 'Pendiente' | 'Rechazada' | 'Otra';

/** Una solicitud vista desde la firma del usuario (`UsuarioEntidad/Firmas`). */
export interface SolicitudDeUsuario {
  /** `null` si no hay documentos para descargar. */
  documentoId: string | null;
  identificacion: string;
  entidad: string;
  estado: string;
  situacion: Situacion;
  fechaSolicitud: string;
  fechaFirma: string | null;
  motivoRechazo: string | null;
}

export interface FirmasUsuario {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  perfil: string;
  solicitudes: SolicitudDeUsuario[];
}
