import { ChangeDetectionStrategy, Component, computed, model, signal } from '@angular/core';
import { CERTIFICADO_MAXIMO_BYTES } from '../utils/firma.utils';

/** Archivo `.p12`/`.pfx` del firmante y su clave. El backend valida el certificado y no guarda ninguno de los dos. */
@Component({
  selector: 'app-firma-certificado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <label for="firma-certificado">Su certificado de firma (.p12 o .pfx)</label>
      <input
        id="firma-certificado"
        class="input"
        type="file"
        accept=".p12,.pfx,application/x-pkcs12"
        [attr.aria-invalid]="error() ? 'true' : null"
        aria-describedby="firma-certificado-ayuda"
        (change)="alElegir($event)"
      />
      <p id="firma-certificado-ayuda" [class]="error() ? 'field__error' : 'field__hint'">
        {{
          error() ||
            'El archivo y la clave se usan solo para firmar este documento; no se guardan.'
        }}
      </p>
    </div>

    <div class="field">
      <label for="firma-clave">Clave del certificado</label>
      <input
        id="firma-clave"
        class="input"
        type="password"
        autocomplete="off"
        [value]="clave()"
        (input)="clave.set($any($event.target).value)"
      />
    </div>
  `,
})
export class FirmaCertificadoComponent {
  readonly archivo = model<File | null>(null);
  readonly clave = model('');

  private readonly demasiadoGrande = signal(false);
  protected readonly error = computed(() =>
    this.demasiadoGrande()
      ? 'El archivo es demasiado grande para ser un certificado. Elija el .p12 o .pfx de su firma.'
      : '',
  );

  protected alElegir(evento: Event): void {
    const elegido = (evento.target as HTMLInputElement).files?.[0] ?? null;
    const excede = !!elegido && elegido.size > CERTIFICADO_MAXIMO_BYTES;
    this.demasiadoGrande.set(excede);
    this.archivo.set(excede ? null : elegido);
  }
}
