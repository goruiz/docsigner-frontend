import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TabsModule } from 'primeng/tabs';
import { errorDetail } from '../../../core/api/api-error';
import { downloadPdfFromBase64 } from '../../../shared/files/pdf-download';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { FirmasTableComponent } from '../components/firmas-table.component';
import { FirmasUsuario, SolicitudDeUsuario, Situacion } from '../models/usuario-entidad.models';
import { UsuariosEntidadService } from '../services/usuarios-entidad.service';

type Filtro = Situacion | 'Todas';

/** Solicitudes y firmas de un usuario (solo administradores: ver `AdminAreaComponent`). */
@Component({
  selector: 'app-usuario-firmas-page',
  imports: [
    RouterLink,
    ButtonModule,
    TabsModule,
    PageHeaderComponent,
    FirmasTableComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuario-firmas-page.component.html',
  styleUrl: './usuario-firmas-page.component.scss',
})
export class UsuarioFirmasPageComponent implements OnInit {
  private readonly service = inject(UsuariosEntidadService);
  private readonly notifications = inject(NotificationService);
  private readonly usuarioId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly usuario = signal<FirmasUsuario | null>(null);
  protected readonly loading = signal(true);
  protected readonly filtro = signal<Filtro>('Todas');
  protected readonly pestana = signal<'solicitudes' | 'firmas'>('solicitudes');
  protected readonly totalFirmas = computed(
    () => this.usuario()?.solicitudes.filter((s) => s.situacion === 'Firmada').length ?? 0,
  );

  /** Las tarjetas de resumen son también el filtro de la tabla. */
  protected readonly resumen = computed(() => {
    const solicitudes = this.usuario()?.solicitudes ?? [];
    const contar = (s: Situacion) => solicitudes.filter((x) => x.situacion === s).length;
    return [
      { valor: 'Todas' as Filtro, etiqueta: 'Solicitudes', total: solicitudes.length },
      { valor: 'Firmada' as Filtro, etiqueta: 'Firmadas', total: contar('Firmada') },
      { valor: 'Pendiente' as Filtro, etiqueta: 'Pendientes', total: contar('Pendiente') },
      { valor: 'Rechazada' as Filtro, etiqueta: 'Rechazadas', total: contar('Rechazada') },
    ];
  });

  protected readonly filas = computed(() => {
    const filtro = this.pestana() === 'firmas' ? 'Firmada' : this.filtro();
    const solicitudes = this.usuario()?.solicitudes ?? [];
    return filtro === 'Todas' ? solicitudes : solicitudes.filter((s) => s.situacion === filtro);
  });

  protected cambiarPestana(valor: unknown): void {
    this.pestana.set(valor === 'firmas' ? 'firmas' : 'solicitudes');
  }

  ngOnInit(): void {
    this.service.getFirmas(this.usuarioId).subscribe({
      next: ({ datos }) => {
        this.usuario.set(datos);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notifications.error(
          'Error',
          errorDetail(err, 'No se pudieron cargar las solicitudes del usuario'),
        );
      },
    });
  }

  protected descargar(solicitud: SolicitudDeUsuario): void {
    this.service.getDocumentoFirma(this.usuarioId, solicitud.documentoId!).subscribe({
      next: (documentos) => {
        if (!documentos?.length) {
          this.notifications.warn('Sin documentos', 'No se puede descargar el documento');
          return;
        }
        documentos.forEach((base64, i) =>
          downloadPdfFromBase64(base64, `${solicitud.entidad}_${i + 1}.pdf`),
        );
      },
      error: () => this.notifications.error('Error', 'No se pudo descargar el documento'),
    });
  }
}
