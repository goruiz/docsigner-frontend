import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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

type Campo = 'nueva' | 'confirmacion';

const MENSAJES: Record<Campo, MensajesError> = {
  nueva: MENSAJES_NUEVA,
  confirmacion: MENSAJES_CONFIRMACION,
};

/** Destino del enlace del correo (`/restablecer-contrasena#<token>`). */
@Component({
  selector: 'app-restablecer-contrasena-page',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './restablecer-contrasena-page.component.html',
  styleUrl: './auth.scss',
})
export class RestablecerContrasenaPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly token = inject(ActivatedRoute).snapshot.fragment ?? '';
  protected readonly ayuda = AYUDA_CONTRASENA;

  protected readonly form = new FormGroup(controlesContrasenaNueva(), {
    validators: coinciden('nueva', 'confirmacion'),
  });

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
    this.auth.restablecerContrasena(this.token, this.form.controls.nueva.value).subscribe({
      next: () => {
        // Una sesión abierta en este navegador ya no tiene por qué ser la de este usuario.
        this.auth.logout();
        void this.router.navigate(['/login'], { queryParams: { restablecida: 1 } });
      },
      error: (err: unknown) => {
        this.enviando.set(false);
        this.errorServidor.set(mensajeFalloAcceso(err, 'No se pudo cambiar la contraseña.'));
      },
    });
  }
}
