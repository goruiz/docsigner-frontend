import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { SolicitudEstadoTagComponent } from '../../../shared/ui/solicitud-estado-tag.component';
import { DEFAULT_PAGE_SIZE, ROWS_PER_PAGE_OPTIONS } from '../../../shared/utils/table.utils';
import { SolicitudDeUsuario } from '../models/usuario-entidad.models';

/** Tabla de solicitudes vistas desde la firma de un usuario. */
@Component({
  selector: 'app-firmas-table',
  imports: [DatePipe, ButtonModule, TableModule, EmptyStateComponent, SolicitudEstadoTagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-table
      [value]="solicitudes()"
      [loading]="loading()"
      [paginator]="true"
      [rows]="filasPorPagina"
      [rowsPerPageOptions]="rowsPerPageOptions"
      [showCurrentPageReport]="true"
      currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} registros"
      sortField="fechaSolicitud"
      [sortOrder]="-1"
    >
      <ng-template #header>
        <tr>
          <th pSortableColumn="entidad">Entidad <p-sortIcon field="entidad" /></th>
          <th>Identificación</th>
          <th pSortableColumn="estado">Estado <p-sortIcon field="estado" /></th>
          <th pSortableColumn="fechaSolicitud">
            Fecha de solicitud <p-sortIcon field="fechaSolicitud" />
          </th>
          <th pSortableColumn="fechaFirma">Fecha de firma <p-sortIcon field="fechaFirma" /></th>
          <th class="col-actions">Documento</th>
        </tr>
      </ng-template>

      <ng-template #body let-row>
        <tr>
          <td class="table-primary">{{ row.entidad }}</td>
          <td>{{ row.identificacion }}</td>
          <td>
            <app-solicitud-estado-tag [descripcion]="row.estado" />
            @if (row.motivoRechazo) {
              <div class="table-muted">{{ row.motivoRechazo }}</div>
            }
          </td>
          <td class="table-muted">{{ row.fechaSolicitud | date: 'short' }}</td>
          <td class="table-muted">{{ (row.fechaFirma | date: 'short') ?? '—' }}</td>
          <td>
            @if (row.documentoId) {
              <p-button
                label="Descargar"
                icon="pi pi-download"
                severity="secondary"
                size="small"
                [outlined]="true"
                (onClick)="descargar.emit(row)"
              />
            }
          </td>
        </tr>
      </ng-template>

      <ng-template #emptymessage>
        <tr>
          <td colspan="6">
            <app-empty-state
              icon="pi pi-file"
              title="No hay solicitudes para mostrar"
              [text]="textoVacio()"
            />
          </td>
        </tr>
      </ng-template>
    </p-table>
  `,
})
export class FirmasTableComponent {
  readonly solicitudes = input.required<SolicitudDeUsuario[]>();
  readonly loading = input(false);
  readonly textoVacio = input('');
  readonly descargar = output<SolicitudDeUsuario>();

  protected readonly rowsPerPageOptions = ROWS_PER_PAGE_OPTIONS;
  protected readonly filasPorPagina = DEFAULT_PAGE_SIZE;
}
