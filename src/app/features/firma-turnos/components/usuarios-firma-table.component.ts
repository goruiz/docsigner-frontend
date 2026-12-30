import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
import { UsuarioFirmaMasiva } from '../models/firma-turnos.models';
import { FirmaTurnosService } from '../services/firma-turnos.service';

/** Usuarios del portal con el resumen de sus envíos (vista del administrador). */
@Component({
  selector: 'app-usuarios-firma-table',
  imports: [RouterLink, TableModule, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-table
      [value]="usuarios()"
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
          <th>Usuario</th>
          <th>Email</th>
          <th>Firmas masivas</th>
          <th>Pendientes</th>
          <th>Completadas</th>
          <th>Rechazadas o vencidas</th>
          <th>Último envío</th>
        </tr>
      </ng-template>

      <ng-template #body let-u>
        <tr class="row-link" (click)="abrir(u)">
          <td class="table-primary">
            <a class="link" [routerLink]="['usuarios', u.usuarioId]">{{ u.nombre }}</a>
          </td>
          <td class="table-muted">{{ u.email }}</td>
          <td>{{ u.total }}</td>
          <td>{{ u.pendientes }}</td>
          <td>{{ u.completados }}</td>
          <td>{{ u.noCompletados }}</td>
          <td class="table-muted">{{ u.ultimoEnvio ? fecha(u.ultimoEnvio) : '—' }}</td>
        </tr>
      </ng-template>

      <ng-template #emptymessage>
        <tr>
          <td colspan="7">
            <app-empty-state
              icon="pi pi-users"
              title="No hay usuarios para mostrar"
              text="Los usuarios se crean en «Administración de usuarios»."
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
export class UsuariosFirmaTableComponent {
  private readonly servicio = inject(FirmaTurnosService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly fecha = formatearFecha;
  protected readonly filasPorPagina = DEFAULT_PAGE_SIZE;
  protected readonly opcionesDeFilas = ROWS_PER_PAGE_OPTIONS;
  protected readonly usuarios = signal<UsuarioFirmaMasiva[]>([]);
  protected readonly total = signal(0);
  protected readonly cargando = signal(true);

  private secuencia = 0;

  protected cargar(evento: TableLazyLoadEvent): void {
    const { page, pageSize } = toPageRequest(evento);
    const secuencia = ++this.secuencia;
    this.cargando.set(true);
    this.servicio.usuarios(page, pageSize).subscribe({
      next: (pagina) => {
        if (secuencia !== this.secuencia) return;
        this.usuarios.set(pagina.elementos);
        this.total.set(pagina.total);
        this.cargando.set(false);
      },
      error: (err) => {
        if (secuencia !== this.secuencia) return;
        this.cargando.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar los usuarios'));
      },
    });
  }

  protected abrir(usuario: UsuarioFirmaMasiva): void {
    void this.router.navigate(['/solicitudes-turnos-docsigner/usuarios', usuario.usuarioId]);
  }
}
