import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { errorDetail } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { FieldErrorComponent } from '../../../shared/ui/field-error.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import {
  MensajesError,
  Validadores,
  mensajeError,
  normalizarCelular,
} from '../../../shared/validators/form-validators';
import { CertificadosService } from '../../certificados/services/certificados.service';
import {
  MAX_ARCHIVOS,
  MAX_BYTES_ARCHIVO,
} from '../../nueva-solicitud/models/nueva-solicitud.models';
import { archivoABase64 } from '../../nueva-solicitud/services/nueva-solicitud.service';
import { SolicitudesService } from '../../solicitudes/services/solicitudes.service';
import { CrearTurnosPeticion, MAX_FIRMANTES } from '../models/firma-turnos.models';
import { FirmaTurnosService } from '../services/firma-turnos.service';

interface Opcion {
  label: string;
  value: string;
}

const obligatorio = (...otros: ReturnType<typeof Validators.maxLength>[]) => ({
  nonNullable: true as const,
  validators: [Validators.required, ...otros],
});

function nuevoFirmante() {
  return new FormGroup({
    identificacion: new FormControl('', obligatorio(Validadores.identificacion)),
    nombres: new FormControl('', obligatorio(Validators.maxLength(100), Validadores.nombrePersona)),
    apellidos: new FormControl(
      '',
      obligatorio(Validators.maxLength(100), Validadores.nombrePersona),
    ),
    email: new FormControl('', obligatorio(Validadores.correo, Validators.maxLength(200))),
    celular: new FormControl('', obligatorio(Validadores.celular)),
  });
}

type FormFirmante = ReturnType<typeof nuevoFirmante>;
type CampoFirmante = keyof FormFirmante['controls'];

const MENSAJES: Record<CampoFirmante, MensajesError> = {
  identificacion: {
    required: 'Ingrese la cédula o el RUC.',
    identificacion: 'Cédula o RUC no válido.',
  },
  nombres: {
    required: 'Ingrese los nombres.',
    nombre: 'Use solo letras.',
    maxlength: 'Máximo 100 caracteres.',
  },
  apellidos: {
    required: 'Ingrese los apellidos.',
    nombre: 'Use solo letras.',
    maxlength: 'Máximo 100 caracteres.',
  },
  email: {
    required: 'Ingrese el correo.',
    correo: 'Correo no válido.',
    maxlength: 'Máximo 200 caracteres.',
  },
  celular: { required: 'Ingrese el celular.', celular: 'Celular no válido, p. ej. 0991234567.' },
};

/** Preparación de un envío por turnos: documentos, firmantes en orden y firma opcional de la empresa. */
@Component({
  selector: 'app-turnos-nuevo-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    SelectModule,
    FieldErrorComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './turnos-nuevo-page.component.html',
})
export class TurnosNuevoPageComponent implements OnInit {
  private readonly servicio = inject(FirmaTurnosService);
  private readonly catalogos = inject(SolicitudesService);
  private readonly certificados = inject(CertificadosService);
  private readonly permisos = inject(PermissionsService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly cambios = inject(ChangeDetectorRef);

  protected readonly maxArchivos = MAX_ARCHIVOS;
  protected readonly maxFirmantes = MAX_FIRMANTES;
  protected readonly entidades = signal<Opcion[]>([]);
  protected readonly sellos = signal<Opcion[]>([]);
  /** La firma de la empresa solo la puede agregar un administrador. */
  protected readonly esAdmin = signal(false);
  protected readonly archivos = signal<File[]>([]);
  protected readonly errorArchivos = signal<string | null>(null);
  protected readonly enviando = signal(false);

  protected readonly form = new FormGroup({
    entidadId: new FormControl<string | null>(null, Validators.required),
    codigo: new FormControl('', { nonNullable: true, validators: Validators.maxLength(100) }),
    emailNotificantes: new FormControl('', {
      nonNullable: true,
      validators: Validadores.listaCorreos,
    }),
    certificadoAcronimo: new FormControl<string | null>(null),
    firmantes: new FormArray<FormFirmante>([nuevoFirmante()]),
  });

  protected get firmantes(): FormArray<FormFirmante> {
    return this.form.controls.firmantes;
  }

  ngOnInit(): void {
    this.catalogos.getEntidades().subscribe({
      next: (resp) =>
        this.entidades.set(resp?.datos?.map((e) => ({ label: e.descripcion, value: e.id })) ?? []),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
    this.permisos.resolveAccess().subscribe((acceso) => {
      this.esAdmin.set(acceso.isAdmin);
      if (acceso.isAdmin) this.cargarSellos();
    });
  }

  private cargarSellos(): void {
    this.certificados.listar().subscribe({
      next: (lista) =>
        this.sellos.set(
          lista.filter((c) => c.activo).map((c) => ({ label: c.nombre, value: c.acronimo })),
        ),
      error: (err) =>
        this.notifications.error(
          'Error',
          errorDetail(err, 'No se pudieron cargar los certificados'),
        ),
    });
  }

  protected error(indice: number, campo: CampoFirmante): string | null {
    const control = this.firmantes.at(indice).controls[campo];
    return control.touched || control.dirty ? mensajeError(control, MENSAJES[campo]) : null;
  }

  // ───────────── Firmantes (el orden de la lista es el orden de firma) ─────────────

  protected agregarFirmante(): void {
    if (this.firmantes.length < MAX_FIRMANTES) this.firmantes.push(nuevoFirmante());
    this.cambios.markForCheck();
  }

  protected quitarFirmante(indice: number): void {
    if (this.firmantes.length > 1) this.firmantes.removeAt(indice);
    this.cambios.markForCheck();
  }

  protected mover(indice: number, salto: -1 | 1): void {
    const destino = indice + salto;
    if (destino < 0 || destino >= this.firmantes.length) return;
    const grupo = this.firmantes.at(indice);
    this.firmantes.removeAt(indice);
    this.firmantes.insert(destino, grupo);
    this.cambios.markForCheck();
  }

  // ───────────── Documentos ─────────────

  protected seleccionar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const actuales = this.archivos();
    const nuevos = Array.from(input.files ?? []).filter(
      (n) => !actuales.some((a) => a.name === n.name && a.size === n.size),
    );
    input.value = '';
    if (!nuevos.length) return;
    const todos = [...actuales, ...nuevos];
    this.archivos.set(todos);
    this.errorArchivos.set(this.validarArchivos(todos));
  }

  protected quitarArchivo(indice: number): void {
    const restantes = this.archivos().filter((_, i) => i !== indice);
    this.archivos.set(restantes);
    this.errorArchivos.set(restantes.length ? this.validarArchivos(restantes) : null);
  }

  private validarArchivos(files: File[]): string | null {
    if (files.length === 0) return 'Seleccione al menos un PDF.';
    if (files.length > MAX_ARCHIVOS) return `Máximo ${MAX_ARCHIVOS} archivos.`;
    for (const f of files) {
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf')
        return `"${f.name}" no es un PDF.`;
      if (f.size > MAX_BYTES_ARCHIVO) return `"${f.name}" supera los 20 MB.`;
      if (f.size === 0) return `"${f.name}" está vacío.`;
    }
    return null;
  }

  // ───────────── Envío ─────────────

  protected async enviar(): Promise<void> {
    if (this.enviando()) return;
    this.form.markAllAsTouched();
    const errorArchivos = this.validarArchivos(this.archivos());
    this.errorArchivos.set(errorArchivos);
    if (this.form.invalid || errorArchivos) {
      this.notifications.warn('Revise el formulario', 'Corrija los campos marcados');
      return;
    }

    this.enviando.set(true);
    try {
      const v = this.form.getRawValue();
      const peticion: CrearTurnosPeticion = {
        entidadId: v.entidadId as string,
        archivo: await Promise.all(this.archivos().map(archivoABase64)),
        firmantes: v.firmantes.map((f) => ({
          identificacion: f.identificacion.trim(),
          nombres: f.nombres.trim(),
          apellidos: f.apellidos.trim(),
          email: f.email.trim(),
          celular: normalizarCelular(f.celular.trim()),
        })),
      };
      if (v.codigo.trim()) peticion.codigo = v.codigo.trim();
      const notificantes = v.emailNotificantes
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .join(',');
      if (notificantes) peticion.emailNotificantes = notificantes;
      if (v.certificadoAcronimo) peticion.certificadoAcronimo = v.certificadoAcronimo;

      this.servicio.crear(peticion).subscribe({
        next: () => {
          this.enviando.set(false);
          this.notifications.success('Enviado', 'Se avisó al primer firmante');
          void this.router.navigate(['/solicitudes-turnos-docsigner']);
        },
        error: (err) => {
          this.enviando.set(false);
          this.notifications.error('Error', errorDetail(err, 'No se pudo crear el envío'));
        },
      });
    } catch {
      this.enviando.set(false);
      this.notifications.error('Error', 'No se pudo leer alguno de los archivos');
    }
  }
}
