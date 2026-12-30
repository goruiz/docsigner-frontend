import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import {
  DEFAULT_PAGE_SIZE,
  ROWS_PER_PAGE_OPTIONS,
  toPageRequest,
} from '../../../shared/utils/table.utils';
import { formatearFecha } from '../../firma/utils/firma.utils';
import { ETIQUETA_CADENA, EnvioResumen } from '../models/firma-turnos.models';
import { FirmaTurnosService } from '../services/firma-turnos.service';

/** Envíos de un usuario, pendientes y terminados. Al elegir uno se abre su detalle. */
@Component({
  selector: 'app-envios-table',
  imports: [RouterLink, TableModule, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-table
      [value]="envios()"
      [lazy]="true"
      (onLazyLoad)="cargar($event)"
      [paginator]="true"
      [rows]="filasPorPagina"
      [totalRecords]="total()"
      [loading]="cargando()"
      [rowsPerPageOptions]="opcionesDeFilas"
      [rowHover]="true"
      [showCurrentPageReport]="true"
      currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} registros"
    >
      <ng-template #header>
        <tr>
          <th>Entidad</th>
          <th>Código</th>
          <th>Enviado</th>
          <th>Vence</th>
          <th>Firmas</th>
          <th>Estado</th>
        </tr>
      </ng-template>

      <ng-template #body let-e>
        <tr class="row-link" (click)="abrir(e)">
          <td class="table-primary">
            <a class="link" [routerLink]="['/solicitudes-turnos-docsigner/envios', e.id]">
              {{ e.entidad }}
            </a>
          </td>
          <td>{{ e.codigo || '—' }}</td>
          <td class="table-muted">{{ fecha(e.fechaIngreso) }}</td>
          <td class="table-muted">{{ fecha(e.fechaVigencia) }}</td>
          <td>{{ e.firmados }} de {{ e.totalFirmantes }}</td>
          <td>
            <span [class]="'badge badge--dot badge--' + etiqueta(e).tono">
              {{ etiqueta(e).texto }}
            </span>
          </td>
        </tr>
      </ng-template>

      <ng-template #emptymessage>
        <tr>
          <td colspan="6">
            <app-empty-state
              icon="pi pi-sort-numeric-down"
              title="No hay firmas masivas para mostrar"
              [text]="textoVacio()"
            />
          </td>
        </tr>
      </ng-template>
    </p-table>
  `,
  styles: `
    .row-link {
      cursor: pointer;
    }
  `,
})
export class EnviosTableComponent {
  private readonly servicio = inject(FirmaTurnosService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  /** Sin valor, los envíos del usuario de la sesión. */
  readonly usuarioId = input<number | null>(null);
  readonly textoVacio = input('');
  /** Nombre del dueño de la lista, cuando llega la primera página. */
  readonly usuario = output<string>();

  protected readonly fecha = formatearFecha;
  protected readonly filasPorPagina = DEFAULT_PAGE_SIZE;
  protected readonly opcionesDeFilas = ROWS_PER_PAGE_OPTIONS;
  protected readonly envios = signal<EnvioResumen[]>([]);
  protected readonly total = signal(0);
  protected readonly cargando = signal(true);

  private secuencia = 0;

  protected etiqueta(envio: EnvioResumen) {
    return ETIQUETA_CADENA[envio.estado];
  }

  protected cargar(evento: TableLazyLoadEvent): void {
    const { page, pageSize } = toPageRequest(evento);
    const secuencia = ++this.secuencia;
    this.cargando.set(true);
    this.servicio.listar(page, pageSize, this.usuarioId()).subscribe({
      next: (pagina) => {
        if (secuencia !== this.secuencia) return;
        this.envios.set(pagina.elementos);
        this.total.set(pagina.total);
        this.cargando.set(false);
        if (pagina.usuario) this.usuario.emit(pagina.usuario);
      },
      error: (err) => {
        if (secuencia !== this.secuencia) return;
        this.cargando.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar los envíos'));
      },
    });
  }

  protected abrir(envio: EnvioResumen): void {
    void this.router.navigate(['/solicitudes-turnos-docsigner/envios', envio.id]);
  }
}
