import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NativeApiClient } from '../../../core/api/api-client';

export interface Certificado {
  id: string;
  nombre: string;
  acronimo: string;
  activo: boolean;
}

export interface NuevoCertificado {
  nombre: string;
  clave: string;
  acronimo: string;
  /** Contenido del archivo .p12/.pfx en Base64. */
  base64: string;
}

/** Catálogo de certificados de la empresa (`/api/docsigner/certificado`, solo administradores). */
@Injectable({ providedIn: 'root' })
export class CertificadosService {
  private readonly api = inject(NativeApiClient);

  listar(): Observable<Certificado[]> {
    return this.api.get<Certificado[]>('certificado');
  }

  crear({ base64, ...certificado }: NuevoCertificado): Observable<Certificado> {
    return this.api.post<Certificado>('certificado', { certificado, base64 });
  }

  eliminar(id: string): Observable<unknown> {
    return this.api.delete<unknown>(`certificado/${id}`);
  }

  /** Detalle con el archivo en Base64 (la respuesta trae también la clave, que aquí no se usa). */
  obtenerArchivo(id: string): Observable<{ archivo: string }> {
    return this.api.get<{ archivo: string }>(`certificado/${id}`);
  }
}
