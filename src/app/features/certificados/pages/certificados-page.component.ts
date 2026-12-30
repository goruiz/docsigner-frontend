import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { FieldErrorComponent } from '../../../shared/ui/field-error.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header.component';
import { DEFAULT_PAGE_SIZE, ROWS_PER_PAGE_OPTIONS } from '../../../shared/utils/table.utils';
import { archivoABase64 } from '../../nueva-solicitud/services/nueva-solicitud.service';
import { Certificado, CertificadosService } from '../services/certificados.service';

const MAX_BYTES_CERTIFICADO = 200 * 1024;

/** Certificados .p12 de la empresa, con los que se puede firmar al final de un envío por turnos. */
@Component({
  selector: 'app-certificados-page',
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    EmptyStateComponent,
    FieldErrorComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './certificados-page.component.html',
})
export class CertificadosPageComponent implements OnInit {
  private readonly servicio = inject(CertificadosService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly certificados = signal<Certificado[]>([]);
  protected readonly cargando = signal(true);
  protected readonly filasPorPagina = DEFAULT_PAGE_SIZE;
  protected readonly opcionesDeFilas = ROWS_PER_PAGE_OPTIONS;
  protected readonly abierto = signal(false);
  protected readonly guardando = signal(false);
  protected readonly archivo = signal<File | null>(null);
  protected readonly errorArchivo = signal<string | null>(null);

  protected readonly form = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    acronimo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20)],
    }),
    clave: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  ngOnInit(): void {
    this.cargar();
  }

  protected abrir(): void {
    this.form.reset();
    this.archivo.set(null);
    this.errorArchivo.set(null);
    this.abierto.set(true);
  }

  protected cerrar(): void {
    this.abierto.set(false);
    // La clave no se conserva en el formulario una vez cerrado.
    this.form.reset();
    this.archivo.set(null);
  }

  protected seleccionar(evento: Event): void {
    const archivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    this.archivo.set(archivo);
    this.errorArchivo.set(archivo ? this.validarArchivo(archivo) : null);
  }

  protected async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.form.markAllAsTouched();
    const archivo = this.archivo();
    const errorArchivo = this.validarArchivo(archivo);
    this.errorArchivo.set(errorArchivo);
    if (this.form.invalid || !archivo || errorArchivo) return;

    const { nombre, clave } = this.form.getRawValue();
    const acronimo = this.form.controls.acronimo.value.trim().toUpperCase();
    if (this.certificados().some((c) => c.acronimo.toUpperCase() === acronimo)) {
      this.notifications.warn('Acrónimo repetido', 'Ya hay un certificado con ese acrónimo.');
      return;
    }

    this.guardando.set(true);
    try {
      const base64 = await archivoABase64(archivo);
      this.servicio.crear({ nombre: nombre.trim(), acronimo, clave, base64 }).subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrar();
          this.notifications.success('Certificado guardado', 'Ya puede usarlo en un envío');
          this.cargar();
        },
        error: (err) => {
          this.guardando.set(false);
          this.notifications.error('Error', errorDetail(err, 'No se pudo guardar el certificado'));
        },
      });
    } catch {
      this.guardando.set(false);
      this.notifications.error('Error', 'No se pudo leer el archivo');
    }
  }

  protected confirmarEliminar(certificado: Certificado): void {
    this.confirmation.confirm({
      header: 'Eliminar certificado',
      message: `¿Seguro que desea eliminar «${certificado.nombre}»? Los envíos pendientes que lo usen no podrán completarse.`,
      icon: 'pi pi-exclamation-triangle',
      rejectLabel: 'Cancelar',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      acceptLabel: 'Sí, eliminar',
      acceptButtonProps: { severity: 'danger' },
      accept: () => this.eliminar(certificado.id),
    });
  }

  protected eliminar(id: string): void {
    this.servicio.eliminar(id).subscribe({
      next: () => {
        this.notifications.success('Certificado eliminado', 'Se eliminó correctamente');
        this.cargar();
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo eliminar el certificado')),
    });
  }

  protected descargar(certificado: Certificado): void {
    this.servicio.obtenerArchivo(certificado.id).subscribe({
      next: ({ archivo }) => {
        const bytes = Uint8Array.from(atob(archivo), (c) => c.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/x-pkcs12' }));
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `${certificado.acronimo}.p12`;
        enlace.click();
        URL.revokeObjectURL(url);
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudo descargar el certificado')),
    });
  }

  private validarArchivo(archivo: File | null): string | null {
    if (!archivo) return 'Elija el archivo del certificado.';
    if (!/\.(p12|pfx)$/i.test(archivo.name)) return 'El archivo debe ser .p12 o .pfx.';
    if (archivo.size === 0 || archivo.size > MAX_BYTES_CERTIFICADO)
      return 'El archivo está vacío o supera los 200 KB.';
    return null;
  }

  private cargar(): void {
    this.cargando.set(true);
    this.servicio.listar().subscribe({
      next: (lista) => {
        this.certificados.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notifications.error(
          'Error',
          errorDetail(err, 'No se pudieron cargar los certificados'),
        );
      },
    });
  }
}
