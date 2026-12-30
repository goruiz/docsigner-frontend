import { Tone } from '../../../shared/ui/tone';

export const MAX_FIRMANTES = 10;

export type EstadoCadena =
  'EnCurso' | 'PorCerrar' | 'Completada' | 'Rechazada' | 'Anulada' | 'Vencida';

export type EstadoTurno = 'EnEspera' | 'EnTurno' | 'Firmado' | 'Rechazado';

export interface Firmante {
  identificacion: string;
  nombres: string;
  apellidos: string;
  email: string;
  celular: string;
}

/** Cuerpo de `POST firma-turnos`. El orden de `firmantes` es el orden de firma; `archivo` son PDF en Base64. */
export interface CrearTurnosPeticion {
  entidadId: string;
  codigo?: string;
  emailNotificantes?: string;
  certificadoAcronimo?: string;
  archivo: string[];
  firmantes: Firmante[];
}

export interface FirmanteSeguimiento {
  orden: number;
  nombre: string;
  email: string;
  estado: EstadoTurno;
  fecha?: string | null;
  motivoRechazo?: string | null;
  /** Solo llega para quien tiene el turno. */
  urlFirma?: string | null;
}

export interface EnvioTurnos {
  id: string;
  entidad: string;
  codigo?: string | null;
  estado: EstadoCadena;
  conSello: boolean;
  fechaIngreso: string;
  fechaVigencia: string;
  documentoFinalId?: string | null;
  usuarioId?: number | null;
  usuario?: string | null;
  firmantes: FirmanteSeguimiento[];
}

interface Etiqueta {
  texto: string;
  tono: Tone;
}

export const ETIQUETA_CADENA: Record<EstadoCadena, Etiqueta> = {
  EnCurso: { texto: 'En curso', tono: 'info' },
  PorCerrar: { texto: 'Falta cerrar', tono: 'warn' },
  Completada: { texto: 'Completado', tono: 'success' },
  Rechazada: { texto: 'Rechazado', tono: 'danger' },
  Anulada: { texto: 'Anulado', tono: 'neutral' },
  Vencida: { texto: 'Vencido', tono: 'warn' },
};

export const ETIQUETA_TURNO: Record<EstadoTurno, Etiqueta> = {
  EnEspera: { texto: 'En espera', tono: 'neutral' },
  EnTurno: { texto: 'Le toca firmar', tono: 'info' },
  Firmado: { texto: 'Firmó', tono: 'success' },
  Rechazado: { texto: 'Rechazó', tono: 'danger' },
};

export interface Pagina<T> {
  total: number;
  pagina: number;
  tamanoPagina: number;
  elementos: T[];
}

/** Fila de la tabla de usuarios que ve el administrador. */
export interface UsuarioFirmaMasiva {
  usuarioId: number;
  nombre: string;
  email: string;
  total: number;
  /** En curso o por cerrar. */
  pendientes: number;
  completados: number;
  /** Rechazados, anulados o vencidos. */
  noCompletados: number;
  ultimoEnvio?: string | null;
}

/** Fila de la tabla de envíos. */
export interface EnvioResumen {
  id: string;
  entidad: string;
  codigo?: string | null;
  estado: EstadoCadena;
  fechaIngreso: string;
  fechaVigencia: string;
  firmados: number;
  totalFirmantes: number;
}

export interface PaginaEnvios extends Pagina<EnvioResumen> {
  usuarioId: number;
  usuario?: string | null;
}
