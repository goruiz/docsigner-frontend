import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { EnviosTableComponent } from '../components/envios-table.component';

/** Envíos de un usuario elegido por el administrador (el backend rechaza a quien no lo sea). */
@Component({
  selector: 'app-turnos-usuario-page',
  imports: [RouterLink, PageHeaderComponent, EnviosTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <app-page-header
        [title]="usuario() ? 'Firma masiva de ' + usuario() : 'Firma masiva'"
        subtitle="Envíos pendientes y terminados de este usuario."
      >
        <a class="link" routerLink="/solicitudes-turnos-docsigner">
          <i class="pi pi-arrow-left" aria-hidden="true"></i> Volver a los usuarios
        </a>
      </app-page-header>

      <section class="card card--flush" aria-label="Firmas masivas del usuario">
        <app-envios-table
          [usuarioId]="usuarioId"
          textoVacio="Este usuario todavía no ha enviado documentos a firma masiva."
          (usuario)="usuario.set($event)"
        />
      </section>
    </div>
  `,
})
export class TurnosUsuarioPageComponent {
  protected readonly usuarioId = Number(inject(ActivatedRoute).snapshot.paramMap.get('usuarioId'));
  protected readonly usuario = signal('');
}
