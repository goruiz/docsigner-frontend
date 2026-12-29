import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { errorDetail } from '../../../core/api/api-error';
import { downloadPdfFromBase64 } from '../../../shared/files/pdf-download';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { FirmasTableComponent } from '../../usuarios-entidad/components/firmas-table.component';
import { SolicitudDeUsuario } from '../../usuarios-entidad/models/usuario-entidad.models';
import { SolicitudesService } from '../services/solicitudes.service';

/** Documentos ya firmados de las solicitudes que creó el usuario de la sesión. */
@Component({
  selector: 'app-mis-firmas',
  imports: [FirmasTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-firmas-table
      [solicitudes]="firmas()"
      [loading]="loading()"
      textoVacio="Aquí aparecen los documentos ya firmados de las solicitudes que usted creó."
      (descargar)="descargar($event)"
    />
  `,
})
export class MisFirmasComponent implements OnInit {
  private readonly service = inject(SolicitudesService);
  private readonly notifications = inject(NotificationService);

  protected readonly firmas = signal<SolicitudDeUsuario[]>([]);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.service.getMisFirmas().subscribe({
      next: ({ datos }) => {
        this.firmas.set(datos.solicitudes.filter((s) => s.situacion === 'Firmada'));
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar sus firmas'));
      },
    });
  }

  protected descargar(firma: SolicitudDeUsuario): void {
    this.service.getDocumentoMiFirma(firma.documentoId!).subscribe({
      next: (documentos) => {
        if (!documentos?.length) {
          this.notifications.warn('Sin documentos', 'No se puede descargar el documento');
          return;
        }
        documentos.forEach((base64, i) =>
          downloadPdfFromBase64(base64, `${firma.entidad}_${i + 1}.pdf`),
        );
      },
      error: () => this.notifications.error('Error', 'No se pudo descargar el documento'),
    });
  }
}
