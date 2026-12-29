import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NativeApiClient } from '../../../core/api/api-client';
import { FirmarPeticion, FirmaResultado, FirmaSolicitud } from '../models/firma.models';

/** Acceso a los endpoints públicos de firma (`/api/docsigner/firma-publica/{guid}`). El firmante se identifica solo por el Guid del enlace. */
@Injectable({ providedIn: 'root' })
export class FirmaService {
  private readonly api = inject(NativeApiClient);

  /** `GET firma-publica/{guid}`: estado y datos mínimos. 404 si el enlace no existe. */
  obtener(guid: string): Observable<FirmaSolicitud> {
    return this.api.get<FirmaSolicitud>(this.ruta(guid));
  }

  /** `GET firma-publica/{guid}/documentos/{id}`: PDF del documento (original o firmado). */
  obtenerDocumento(guid: string, documentoId: string): Observable<Blob> {
    return this.api.getBlob(`${this.ruta(guid)}/documentos/${encodeURIComponent(documentoId)}`);
  }

  /** `POST firma-publica/{guid}/firmar`. */
  firmar(guid: string, peticion: FirmarPeticion): Observable<FirmaResultado> {
    return this.api.post<FirmaResultado>(`${this.ruta(guid)}/firmar`, peticion);
  }

  /** `POST firma-publica/{guid}/firmar-p12` (multipart): firma con el certificado del firmante. */
  firmarConCertificado(guid: string, certificado: File, clave: string): Observable<FirmaResultado> {
    const formulario = new FormData();
    formulario.append('certificado', certificado);
    formulario.append('clave', clave);
    formulario.append('aceptaTerminos', 'true');
    return this.api.post<FirmaResultado>(`${this.ruta(guid)}/firmar-p12`, formulario);
  }

  /** `POST firma-publica/{guid}/rechazar`. */
  rechazar(guid: string, motivo: string): Observable<FirmaResultado> {
    return this.api.post<FirmaResultado>(`${this.ruta(guid)}/rechazar`, { motivo });
  }

  private ruta(guid: string): string {
    return `firma-publica/${encodeURIComponent(guid)}`;
  }
}
