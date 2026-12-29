import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { errorDetail } from '../../../core/api/api-error';
import { Catalogo } from '../../../shared/models/api.models';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { FieldErrorComponent } from '../../../shared/ui/field-error.component';
import { EntidadGuardar, EntidadesService, MetodoFirma } from '../services/entidades.service';

/** Cuatro números separados por comas: x, y, ancho, alto. */
const POSICION = /^\s*\d+(\s*,\s*\d+){3}\s*$/;

@Component({
  selector: 'app-entidad-form',
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TextareaModule,
    ToggleSwitchModule,
    FieldErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entidad-form.component.html',
})
export class EntidadFormComponent implements OnInit {
  private readonly service = inject(EntidadesService);
  private readonly notifications = inject(NotificationService);

  /** Id de la entidad a editar; `null` para crear una nueva. */
  readonly idEntidad = input<string | null>(null);
  /** Se emite al terminar (guardado correcto o cancelación). */
  readonly closed = output<void>();

  protected readonly aplicaciones = signal<Catalogo[]>([]);
  protected readonly guardando = signal(false);

  protected readonly metodosFirma: { valor: MetodoFirma; etiqueta: string }[] = [
    { valor: 'Proveedor', etiqueta: 'Firma en línea (Eclisoft)' },
    { valor: 'CertificadoP12', etiqueta: 'Certificado propio (.p12)' },
    { valor: 'Ambos', etiqueta: 'Ambos: el cliente elige' },
  ];

  protected readonly textos = [
    { campo: 'textoContenido', etiqueta: 'Texto del contenido' },
    { campo: 'textoAceptacion', etiqueta: 'Texto de aceptación' },
    { campo: 'textoRechazo', etiqueta: 'Texto de rechazo' },
    { campo: 'textoExpirado', etiqueta: 'Texto de expirado' },
    { campo: 'textoRecordatorio', etiqueta: 'Texto de recordatorio' },
  ] as const;

  readonly form = new FormGroup({
    descripcion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(250)],
    }),
    aplicacionId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    mesesVigencia: new FormControl(12, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(120)],
    }),
    requiereOtp: new FormControl(false, { nonNullable: true }),
    metodoFirma: new FormControl<MetodoFirma>('Proveedor', { nonNullable: true }),
    posicionFirma: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(POSICION),
    }),
    tipoDocumento: new FormControl('', { nonNullable: true }),
    tipoDocumentoEnvio: new FormControl(0, { nonNullable: true }),
    clase: new FormControl(0, { nonNullable: true }),
    subClase: new FormControl(0, { nonNullable: true }),
    subirGestorDocumental: new FormControl(false, { nonNullable: true }),
    textoContenido: new FormControl('', { nonNullable: true }),
    textoAceptacion: new FormControl('', { nonNullable: true }),
    textoRechazo: new FormControl('', { nonNullable: true }),
    textoExpirado: new FormControl('', { nonNullable: true }),
    textoRecordatorio: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.service.getAplicaciones().subscribe({
      next: (resp) => this.aplicaciones.set(resp.datos),
      error: () => this.notifications.error('Error', 'No se pudieron cargar las aplicaciones'),
    });

    const id = this.idEntidad();
    if (!id) return;
    this.service.getById(id).subscribe({
      next: ({ datos }) => {
        // Los textos sin valor llegan como null y el formulario usa cadenas.
        const valores = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v ?? '']));
        this.form.patchValue(valores);
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo cargar la entidad')),
    });
  }

  protected invalido(campo: keyof EntidadFormComponent['form']['controls']): boolean {
    const control = this.form.controls[campo];
    return control.touched && control.invalid;
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notifications.warn('Formulario inválido', 'Revise los campos marcados');
      return;
    }

    const id = this.idEntidad();
    const entidad: EntidadGuardar = { ...this.form.getRawValue(), ...(id ? { id } : {}) };
    this.guardando.set(true);
    this.service.guardar(entidad).subscribe({
      next: () => {
        this.notifications.success('Éxito', id ? 'Entidad actualizada' : 'Entidad creada');
        this.closed.emit();
      },
      error: (err) => {
        this.guardando.set(false);
        this.notifications.error('Error', errorDetail(err, 'No se pudo guardar la entidad'));
      },
    });
  }
}
