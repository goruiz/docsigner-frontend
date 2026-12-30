import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { EnviosTableComponent } from '../components/envios-table.component';
import { UsuariosFirmaTableComponent } from '../components/usuarios-firma-table.component';

/** Entrada de Firma masiva: el administrador elige un usuario; los demás ven sus propios envíos. */
@Component({
  selector: 'app-turnos-page',
  imports: [RouterLink, PageHeaderComponent, EnviosTableComponent, UsuariosFirmaTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <app-page-header
        title="Firma masiva"
        [subtitle]="
          esAdmin()
            ? 'Elija un usuario para ver sus firmas masivas.'
            : 'Sus firmas masivas, pendientes y terminadas.'
        "
      >
        <a class="btn btn--primary" routerLink="nuevo">
          <i class="pi pi-plus" aria-hidden="true"></i> Nuevo envío
        </a>
      </app-page-header>

      @if (esAdmin() !== null) {
        <section class="card card--flush" aria-label="Listado de firma masiva">
          @if (esAdmin()) {
            <app-usuarios-firma-table />
          } @else {
            <app-envios-table textoVacio="Use «Nuevo envío» para enviar documentos a firmar." />
          }
        </section>
      }
    </div>
  `,
})
export class TurnosPageComponent implements OnInit {
  private readonly permisos = inject(PermissionsService);

  /** `null` mientras se consultan los permisos. */
  protected readonly esAdmin = signal<boolean | null>(null);

  ngOnInit(): void {
    this.permisos.resolveAccess().subscribe((acceso) => this.esAdmin.set(acceso.isAdmin));
  }
}
