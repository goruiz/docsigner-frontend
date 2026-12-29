import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { errorDetail } from '../../../core/api/api-error';
import { downloadPdfFromBase64 } from '../../../shared/files/pdf-download';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { formatearFecha } from '../../firma/utils/firma.utils';
import { SolicitudesService } from '../../solicitudes/services/solicitudes.service';
import { ETIQUETA_CADENA, ETIQUETA_TURNO, EnvioTurnos } from '../models/firma-turnos.models';
import { FirmaTurnosService } from '../services/firma-turnos.service';

const TAMANO = 10;

/** Seguimiento de los envíos por turnos creados por el usuario. */
@Component({
  selector: 'app-turnos-page',
  imports: [RouterLink, ButtonModule, PaginatorModule, EmptyStateComponent, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './turnos-page.component.html',
  styleUrl: './turnos-page.component.scss',
})
export class TurnosPageComponent implements OnInit {
  private readonly servicio = inject(FirmaTurnosService);
  private readonly documentos = inject(SolicitudesService);
  private readonly notifications = inject(NotificationService);

  protected readonly etiquetaCadena = ETIQUETA_CADENA;
  protected readonly etiquetaTurno = ETIQUETA_TURNO;
  protected readonly fecha = formatearFecha;
  protected readonly tamano = TAMANO;

  protected readonly envios = signal<EnvioTurnos[]>([]);
  protected readonly total = signal(0);
  protected readonly primero = signal(0);
  protected readonly cargando = signal(true);
  protected readonly fallo = signal<string | null>(null);
  /** Envío sobre el que hay una acción en curso. */
  protected readonly ocupado = signal<string | null>(null);

  private secuencia = 0;

  ngOnInit(): void {
    this.cargar();
  }

  protected paginar(evento: PaginatorState): void {
    this.primero.set(evento.first ?? 0);
    this.cargar();
  }

  protected cargar(): void {
    const secuencia = ++this.secuencia;
    this.cargando.set(true);
    this.fallo.set(null);
    this.servicio.listar(this.primero() / TAMANO + 1, TAMANO).subscribe({
      next: (pagina) => {
        if (secuencia !== this.secuencia) return;
        this.envios.set(pagina.elementos);
        this.total.set(pagina.total);
        this.cargando.set(false);
      },
      error: (err) => {
        if (secuencia !== this.secuencia) return;
        this.cargando.set(false);
        this.fallo.set(errorDetail(err, 'No se pudieron cargar los envíos'));
      },
    });
  }

  protected reenviar(envio: EnvioTurnos): void {
    if (this.ocupado()) return;
    this.ocupado.set(envio.id);
    this.servicio.reenviar(envio.id).subscribe({
      next: () => {
        this.ocupado.set(null);
        this.notifications.success(
          'Listo',
          envio.estado === 'PorCerrar' ? 'El envío se completó' : 'Se reenvió el correo',
        );
        this.cargar();
      },
      error: (err) => {
        this.ocupado.set(null);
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
    if (!envio.documentoFinalId || this.ocupado()) return;
    this.ocupado.set(envio.id);
    this.documentos.descargarDocumento(envio.documentoFinalId).subscribe({
      next: (pdfs) => {
        this.ocupado.set(null);
        const base = envio.codigo || envio.entidad;
        pdfs.forEach((pdf, i) => downloadPdfFromBase64(pdf, `${base} - firmado ${i + 1}.pdf`));
      },
      error: (err) => {
        this.ocupado.set(null);
        this.notifications.error('Error', errorDetail(err, 'No se pudo descargar el documento'));
      },
    });
  }
}
