import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { errorDetail } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import { downloadPdfFromBase64 } from '../../../shared/files/pdf-download';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { DEFAULT_PAGE_SIZE, ROWS_PER_PAGE_OPTIONS } from '../../../shared/utils/table.utils';
import { formatearFecha } from '../../firma/utils/firma.utils';
import {
  ETIQUETA_CADENA,
  ETIQUETA_TURNO,
  EnvioTurnos,
  FirmanteSeguimiento,
} from '../models/firma-turnos.models';
import { FirmaTurnosService } from '../services/firma-turnos.service';

/** Detalle de una firma masiva: avance de cada firmante y acciones sobre el envío. */
@Component({
  selector: 'app-turnos-detalle-page',
  imports: [RouterLink, ButtonModule, TableModule, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './turnos-detalle-page.component.html',
})
export class TurnosDetallePageComponent implements OnInit {
  private readonly servicio = inject(FirmaTurnosService);
  private readonly permisos = inject(PermissionsService);
  private readonly notifications = inject(NotificationService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  protected readonly etiquetaCadena = ETIQUETA_CADENA;
  protected readonly etiquetaDe = (f: FirmanteSeguimiento) => ETIQUETA_TURNO[f.estado];
  protected readonly fecha = formatearFecha;
  protected readonly filasPorPagina = DEFAULT_PAGE_SIZE;
  protected readonly opcionesDeFilas = ROWS_PER_PAGE_OPTIONS;

  protected readonly envio = signal<EnvioTurnos | null>(null);
  protected readonly esAdmin = signal(false);
  protected readonly cargando = signal(true);
  protected readonly fallo = signal<string | null>(null);
  protected readonly ocupado = signal(false);

  ngOnInit(): void {
    this.permisos.resolveAccess().subscribe((acceso) => this.esAdmin.set(acceso.isAdmin));
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(null);
    this.servicio.obtener(this.id).subscribe({
      next: (envio) => {
        this.envio.set(envio);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.fallo.set(errorDetail(err, 'No se pudo cargar la firma masiva'));
      },
    });
  }

  protected reenviar(envio: EnvioTurnos): void {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.servicio.reenviar(envio.id).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.notifications.success(
          'Listo',
          envio.estado === 'PorCerrar' ? 'El envío se completó' : 'Se reenvió el correo',
        );
        this.cargar();
      },
      error: (err) => {
        this.ocupado.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudo completar la acción'));
      },
    });
  }

  protected async copiarEnlace(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.notifications.success('Enlace copiado', 'Envíelo solo a quien le toca firmar.');
    } catch {
      this.notifications.warn('No se pudo copiar', url);
    }
  }

  protected descargar(envio: EnvioTurnos): void {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.servicio.documentos(envio.id).subscribe({
      next: (pdfs) => {
        this.ocupado.set(false);
        if (!pdfs.length) {
          this.notifications.warn('Sin documentos', 'No se puede descargar el documento');
          return;
        }
        const base = envio.codigo || envio.entidad;
        pdfs.forEach((pdf, i) => downloadPdfFromBase64(pdf, `${base} - firmado ${i + 1}.pdf`));
      },
      error: (err) => {
        this.ocupado.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudo descargar el documento'));
      },
    });
  }
}
