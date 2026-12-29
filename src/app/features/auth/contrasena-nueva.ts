import { FormControl, Validators } from '@angular/forms';
import { MensajesError, Validadores } from '../../shared/validators/form-validators';

export const AYUDA_CONTRASENA = 'Mínimo 8 caracteres, con mayúscula, minúscula y número.';

export const MENSAJES_NUEVA: MensajesError = {
  required: 'Ingrese la contraseña nueva.',
  contrasena: AYUDA_CONTRASENA,
  igualActual: 'La contraseña nueva debe ser distinta de la actual.',
};

export const MENSAJES_CONFIRMACION: MensajesError = {
  required: 'Repita la contraseña nueva.',
  noCoincide: 'Las contraseñas no coinciden.',
};

/** Controles "contraseña nueva" y "confirmación", comunes al cambio y al restablecimiento. */
export const controlesContrasenaNueva = () => ({
  nueva: new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validadores.contrasena],
  }),
  confirmacion: new FormControl('', { nonNullable: true, validators: Validators.required }),
});
