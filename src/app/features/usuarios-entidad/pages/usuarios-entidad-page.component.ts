import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { UsuarioFormComponent } from '../components/usuario-form.component';
import { UsuariosTableComponent } from '../components/usuarios-table.component';
import { UsuariosEntidadService } from '../services/usuarios-entidad.service';

/** Pantalla "Usuarios Entidad" (solo administradores: ver `AdminAreaComponent`). */
@Component({
  selector: 'app-usuarios-entidad-page',
  imports: [
    ButtonModule,
    DialogModule,
    PageHeaderComponent,
    UsuariosTableComponent,
    UsuarioFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <app-page-header
        title="Administración de usuarios"
        subtitle="Cree usuarios, asigne su perfil y revise las solicitudes y firmas de cada uno."
      >
        <p-button label="Nuevo usuario" icon="pi pi-plus" (onClick)="nuevo()" />
      </app-page-header>

      <section class="card card--flush" aria-label="Listado de usuarios">
        <app-usuarios-table
          (view)="verFirmas($event)"
          (edit)="editar($event)"
          (remove)="confirmarEliminar($event)"
        />
      </section>
    </div>

    <p-dialog
      [header]="idUsuario() ? 'Editar usuario' : 'Nuevo usuario'"
      [visible]="displayModal()"
      (visibleChange)="!$event && cerrarModal()"
      [modal]="true"
      [draggable]="false"
      styleClass="dialog--md"
    >
      @if (displayModal()) {
        <app-usuario-form [idUsuario]="idUsuario()" (closed)="cerrarModal()" />
      }
    </p-dialog>
  `,
})
export class UsuariosEntidadPageComponent {
  private readonly service = inject(UsuariosEntidadService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly table = viewChild.required(UsuariosTableComponent);

  protected readonly displayModal = signal(false);
  protected readonly idUsuario = signal<number | null>(null);

  /** Solo abre el detalle si hay algo que mostrar; si no, avisa y se queda en la lista. */
  protected verFirmas(id: number): void {
    this.service.getFirmas(id).subscribe({
      next: ({ datos }) => {
        if (datos.solicitudes.length) {
          void this.router.navigate(['/gestion-usuarios', id, 'solicitudes']);
          return;
        }
        this.notifications.info(
          'Sin solicitudes',
          `${datos.nombres} ${datos.apellidos} no tiene solicitudes ni firmas.`,
        );
      },
      error: (err) =>
        this.notifications.error(
          'Error',
          errorDetail(err, 'No se pudieron consultar las solicitudes del usuario'),
        ),
    });
  }

  protected nuevo(): void {
    this.idUsuario.set(null);
    this.displayModal.set(true);
  }

  protected editar(id: number): void {
    this.idUsuario.set(id);
    this.displayModal.set(true);
  }

  protected cerrarModal(): void {
    this.displayModal.set(false);
    this.idUsuario.set(null);
    this.table().loadData();
  }

  /** Pide confirmación antes de borrar: la acción no se puede deshacer. */
  protected confirmarEliminar(id: number): void {
    this.confirmation.confirm({
      header: 'Eliminar usuario',
      message: '¿Seguro que desea eliminar este usuario? Esta acción no se puede deshacer.',
      icon: 'pi pi-exclamation-triangle',
      rejectLabel: 'Cancelar',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      acceptLabel: 'Sí, eliminar',
      acceptButtonProps: { severity: 'danger' },
      accept: () => this.eliminar(id),
    });
  }

  protected eliminar(id: number): void {
    this.service.eliminar(id).subscribe({
      next: () => {
        this.notifications.success('Usuario eliminado', 'El usuario se eliminó correctamente');
        this.table().loadData();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar el usuario')),
    });
  }
}
