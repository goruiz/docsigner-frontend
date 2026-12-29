import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FirmaSolicitud } from '../models/firma.models';
import { formatearFecha, vigenciaRestante } from '../utils/firma.utils';

/** Datos de la solicitud para el firmante (identificación y correo ya vienen enmascarados del backend). */
@Component({
  selector: 'app-firma-resumen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card card--pad hello" aria-labelledby="resumen-titulo">
      <h1 id="resumen-titulo" class="hello__title">
        Hola{{ solicitud().nombreFirmante ? ', ' + solicitud().nombreFirmante : '' }}
      </h1>
      <p class="hello__text">
        <strong>{{ solicitud().entidad || 'Le' }}</strong>
        {{
          solicitud().entidad
            ? 'le envió un documento para firmar.'
            : 'enviaron un documento para firmar.'
        }}
      </p>
      @if (solicitud().turno) {
        <p class="hello__text" data-testid="turno">
          Usted firma en el puesto {{ solicitud().turno }} de {{ solicitud().totalFirmantes }}.
        </p>
      }
      <p class="hello__due">
        <span><i class="pi pi-clock" aria-hidden="true"></i> Firme hasta el {{ vigencia() }}</span>
        @if (restante()) {
          <span class="badge badge--warn">{{ restante() }}</span>
        }
      </p>
      <details class="more">
        <summary>Ver mis datos</summary>
        <dl class="detail-list">
          <div>
            <dt>Identificación</dt>
            <dd>{{ solicitud().identificacionEnmascarada }}</dd>
          </div>
          <div>
            <dt>Correo</dt>
            <dd>{{ solicitud().emailEnmascarado }}</dd>
          </div>
        </dl>
      </details>
    </section>
  `,
})
export class FirmaResumenComponent {
  readonly solicitud = input.required<FirmaSolicitud>();
  protected readonly vigencia = computed(() => formatearFecha(this.solicitud().fechaVigencia));
  protected readonly restante = computed(() =>
    this.solicitud().estado === 'Pendiente' ? vigenciaRestante(this.solicitud().fechaVigencia) : '',
  );
}
