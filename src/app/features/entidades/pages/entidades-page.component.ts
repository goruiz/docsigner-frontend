import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import {
  DEFAULT_PAGE_SIZE,
  ROWS_PER_PAGE_OPTIONS,
  filterValue,
  toPageRequest,
} from '../../../shared/utils/table.utils';
import { EntidadFormComponent } from '../components/entidad-form.component';
import { EntidadesService, Entidad } from '../services/entidades.service';

/** Pantalla "Entidades" (solo administradores: ver `AdminAreaComponent`). */
@Component({
  selector: 'app-entidades-page',
  imports: [
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    EmptyStateComponent,
    PageHeaderComponent,
    EntidadFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entidades-page.component.html',
})
export class EntidadesPageComponent {
  private readonly service = inject(EntidadesService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly entidades = signal<Entidad[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly rowsPerPageOptions = ROWS_PER_PAGE_OPTIONS;
  protected readonly defaultRows = DEFAULT_PAGE_SIZE;

  protected readonly displayModal = signal(false);
  protected readonly idEntidad = signal<string | null>(null);

  private request = { page: 1, pageSize: DEFAULT_PAGE_SIZE, descripcion: '' };
  private requestSeq = 0;

  protected onLazyLoad(event: TableLazyLoadEvent): void {
    const descripcion = String(filterValue(event.filters, 'descripcion') ?? '');
    this.request = { ...toPageRequest(event), descripcion };
    this.cargar();
  }

  protected abrir(id: string | null): void {
    this.idEntidad.set(id);
    this.displayModal.set(true);
  }

  protected cerrarModal(): void {
    this.displayModal.set(false);
    this.idEntidad.set(null);
    this.cargar();
  }

  /** Pide confirmación antes de borrar: la acción no se puede deshacer. */
  protected confirmarEliminar(entidad: Entidad): void {
    this.confirmation.confirm({
      header: 'Eliminar entidad',
      message: `¿Seguro que desea eliminar «${entidad.descripcion}»? Esta acción no se puede deshacer.`,
      icon: 'pi pi-exclamation-triangle',
      rejectLabel: 'Cancelar',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      acceptLabel: 'Sí, eliminar',
      acceptButtonProps: { severity: 'danger' },
      accept: () => this.eliminar(entidad.id),
    });
  }

  protected eliminar(id: string): void {
    this.service.eliminar(id).subscribe({
      next: () => {
        this.notifications.success('Entidad eliminada', 'La entidad se eliminó correctamente');
        this.cargar();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar la entidad')),
    });
  }

  private cargar(): void {
    const seq = ++this.requestSeq;
    const { page, pageSize, descripcion } = this.request;
    this.loading.set(true);

    this.service.getByFilters(page, pageSize, descripcion || undefined).subscribe({
      next: (resp) => {
        if (seq !== this.requestSeq) return;
        this.entidades.set(resp.datos.data);
        this.total.set(resp.datos.total ?? resp.datos.data.length);
        this.loading.set(false);
      },
      error: (err) => {
        if (seq !== this.requestSeq) return;
        this.loading.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades'));
      },
    });
  }
}
