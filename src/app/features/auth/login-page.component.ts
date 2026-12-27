import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { FieldErrorComponent } from '../../shared/ui/field-error.component';
import { MensajesError, mensajeError } from '../../shared/validators/form-validators';

const MENSAJES: Record<'email' | 'contrasena', MensajesError> = {
  email: {
    required: 'Ingrese su usuario o correo.',
    maxlength: 'Máximo 200 caracteres.',
  },
  contrasena: {
    required: 'Ingrese su contraseña.',
    maxlength: 'Máximo 100 caracteres.',
  },
};

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    contrasena: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
  });

  protected readonly enviando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);
  protected readonly verContrasena = signal(false);

  /** Mensaje de error del campo (solo tras tocarlo), o `null`. */
  protected error(campo: 'email' | 'contrasena'): string | null {
    const control = this.form.controls[campo];
    return control.touched ? mensajeError(control, MENSAJES[campo]) : null;
  }

  protected entrar(): void {
    if (this.enviando()) return;
    this.errorServidor.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    const { email, contrasena } = this.form.getRawValue();
    this.auth.login(email.trim(), contrasena).subscribe({
      next: () => void this.router.navigateByUrl(this.destino()),
      error: (err: unknown) => {
        this.enviando.set(false);
        this.form.controls.contrasena.reset();
        const { status, serverMessage } = toApiError(err);
        this.errorServidor.set(
          status === 0
            ? 'No se pudo conectar con el servidor. Inténtelo de nuevo.'
            : (serverMessage ?? 'No se pudo iniciar sesión.'),
        );
      },
    });
  }

  /** Solo rutas internas: un `returnUrl` hacia otro sitio se ignora. */
  private destino(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url && /^\/(?![/\\])/.test(url) ? url : '/';
  }
}
