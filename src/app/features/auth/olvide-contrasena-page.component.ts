import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FieldErrorComponent } from '../../shared/ui/field-error.component';
import { Validadores, mensajeError } from '../../shared/validators/form-validators';
import { mensajeFalloAcceso } from './auth-errores';

const MENSAJES = {
  required: 'Ingrese su correo.',
  correo: 'Ingrese un correo válido, p. ej. nombre@empresa.com.',
  maxlength: 'Máximo 200 caracteres.',
};

/** Pide el enlace de recuperación. La respuesta no dice si el correo existe. */
@Component({
  selector: 'app-olvide-contrasena-page',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './olvide-contrasena-page.component.html',
  styleUrl: './auth.scss',
})
export class OlvideContrasenaPageComponent {
  private readonly auth = inject(AuthService);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validadores.correo, Validators.maxLength(200)],
    }),
  });

  protected readonly enviando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);
  /** Mensaje de confirmación una vez enviada la solicitud. */
  protected readonly enviado = signal<string | null>(null);

  protected error(): string | null {
    const control = this.form.controls.email;
    return control.touched ? mensajeError(control, MENSAJES) : null;
  }

  protected enviar(): void {
    if (this.enviando()) return;
    this.errorServidor.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.auth.olvideContrasena(this.form.controls.email.value.trim()).subscribe({
      next: ({ mensaje }) => this.enviado.set(mensaje),
      error: (err: unknown) => {
        this.enviando.set(false);
        this.errorServidor.set(mensajeFalloAcceso(err, 'No se pudo enviar la solicitud.'));
      },
    });
  }
}
