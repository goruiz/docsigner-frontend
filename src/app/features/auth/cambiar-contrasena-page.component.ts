import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FieldErrorComponent } from '../../shared/ui/field-error.component';
import { MensajesError, coinciden, mensajeError } from '../../shared/validators/form-validators';
import { mensajeFalloAcceso } from './auth-errores';
import {
  AYUDA_CONTRASENA,
  MENSAJES_CONFIRMACION,
  MENSAJES_NUEVA,
  controlesContrasenaNueva,
} from './contrasena-nueva';

type Campo = 'actual' | 'nueva' | 'confirmacion';

const MENSAJES: Record<Campo, MensajesError> = {
  actual: { required: 'Ingrese su contraseña actual.' },
  nueva: MENSAJES_NUEVA,
  confirmacion: MENSAJES_CONFIRMACION,
};

/** Cambio de la contraseña propia. Es obligatorio cuando la actual es temporal. */
@Component({
  selector: 'app-cambiar-contrasena-page',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cambiar-contrasena-page.component.html',
  styleUrl: './auth.scss',
})
export class CambiarContrasenaPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly obligatorio = this.auth.debeCambiarContrasena;
  protected readonly ayuda = AYUDA_CONTRASENA;

  protected readonly form = new FormGroup(
    {
      actual: new FormControl('', { nonNullable: true, validators: Validators.required }),
      ...controlesContrasenaNueva(),
    },
    { validators: coinciden('nueva', 'confirmacion') },
  );

  protected readonly enviando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);
  protected readonly ver = signal(false);

  protected error(campo: Campo): string | null {
    const control = this.form.controls[campo];
    return control.touched ? mensajeError(control, MENSAJES[campo]) : null;
  }

  protected guardar(): void {
    if (this.enviando()) return;
    this.errorServidor.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    const { actual, nueva } = this.form.getRawValue();
    this.auth.cambiarContrasena(actual, nueva).subscribe({
      next: () => void this.router.navigateByUrl(this.destino()),
      error: (err: unknown) => {
        this.enviando.set(false);
        this.errorServidor.set(mensajeFalloAcceso(err, 'No se pudo cambiar la contraseña.'));
      },
    });
  }

  /** Obligatorio: la salida es cerrar sesión. Voluntario: volver al portal. */
  protected salir(): void {
    if (this.obligatorio) this.auth.logout();
    void this.router.navigateByUrl(this.obligatorio ? '/login' : '/');
  }

  private destino(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url && /^\/(?![/\\])/.test(url) ? url : '/';
  }
}
