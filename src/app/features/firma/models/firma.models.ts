/** Estado de la solicitud tal como lo informa `GET /api/docsigner/firma-publica/{id}`. */
export type EstadoFirma =
  | 'Pendiente'
  | 'Firmada'
  | 'Rechazada'
  | 'Anulada'
  | 'Vencida'
  | 'NoDisponible'
  /** Firma por turnos: todavía no le toca. */
  | 'EnEspera';

export interface FirmaDocumento {
  id: string;
  nombre: string;
  extension: string;
}

/** Vista pública (reducida y enmascarada) de la solicitud. Ver `docs/PAGINA_FIRMA.md`. */
export interface FirmaSolicitud {
  id: string;
  estado: EstadoFirma;
  entidad?: string;
  nombreFirmante?: string;
  identificacionEnmascarada: string;
  emailEnmascarado: string;
  /** Fecha local de Ecuador sin zona horaria (ISO), tal como la guarda el backend. */
  fechaVigencia: string;
  fechaResultado?: string;
  motivoRechazo?: string;
  requiereOtp: boolean;
  puedeFirmar: boolean;
  /** Se puede firmar con el proveedor de firma. */
  permiteFirmaProveedor: boolean;
  /** Se puede firmar con un certificado .p12 propio. */
  permiteFirmaP12: boolean;
  /** Firma por turnos: posición del firmante; no llega en una solicitud individual. */
  turno?: number | null;
  totalFirmantes?: number | null;
  documentos: FirmaDocumento[];
}

/** Cuerpo de `POST firma-publica/{id}/firmar`. */
export interface FirmarPeticion {
  aceptaTerminos: boolean;
  otp?: string;
}

/** Respuesta de firmar o rechazar. */
export interface FirmaResultado {
  estado: EstadoFirma;
  fechaResultado?: string;
  mensaje: string;
}
