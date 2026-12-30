import { HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {
  envelope,
  provideTestingBase,
  TEST_API_URL,
  TEST_NATIVA_API_URL,
} from '../../../../testing/test-providers';
import { TurnosNuevoPageComponent } from './turnos-nuevo-page.component';

describe('TurnosNuevoPageComponent', () => {
  let fixture: ComponentFixture<TurnosNuevoPageComponent>;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const texto = () => el().textContent?.replace(/\s+/g, ' ') ?? '';
  const boton = (etiqueta: string) =>
    [...el().querySelectorAll('button')].find(
      (b) => b.textContent?.includes(etiqueta) || b.getAttribute('aria-label') === etiqueta,
    )!;

  async function refrescar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function escribir(id: string, valor: string) {
    const input = el().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await refrescar();
  }

  async function firmante(i: number, identificacion: string, nombre: string) {
    await escribir(`identificacion${i}`, identificacion);
    await escribir(`celular${i}`, '099 123 4567');
    await escribir(`nombres${i}`, nombre);
    await escribir(`apellidos${i}`, 'Prueba');
    await escribir(`email${i}`, `${nombre.toLowerCase()}@ejemplo.test`);
  }

  async function elegirPdf() {
    const input = el().querySelector<HTMLInputElement>('#archivos')!;
    const archivo = new File(['%PDF-1.4'], 'contrato.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [archivo], configurable: true });
    input.dispatchEvent(new Event('change'));
    await refrescar();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [TurnosNuevoPageComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TurnosNuevoPageComponent);
    fixture.detectChanges();
    http
      .expectOne(`${TEST_API_URL}/Entidad/Buscar`)
      .flush(envelope([{ id: 'ent1', descripcion: 'Contrato' }]));
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`)
      .flush(
        envelope({
          usuarioId: 1,
          email: 'admin@test.example',
          permiso: { descripcion: 'Administrador' },
        }),
      );
    http.expectOne(`${TEST_NATIVA_API_URL}/certificado`).flush([]);
    await refrescar();
  });

  afterEach(() => http.verify());

  it('no envía si faltan documentos o datos', async () => {
    boton('Enviar al primero').click();
    await refrescar();

    expect(texto()).toContain('Seleccione al menos un PDF.');
    expect(texto()).toContain('Seleccione una entidad.');
    expect(texto()).toContain('Ingrese la cédula o el RUC.');
  });

  it('envía los firmantes en el orden en que quedan en pantalla', async () => {
    (
      fixture.componentInstance as unknown as { form: { patchValue(v: object): void } }
    ).form.patchValue({ entidadId: 'ent1' });
    await elegirPdf();
    await firmante(0, '1710034065', 'Ana');
    boton('Agregar firmante').click();
    await refrescar();
    await firmante(1, '0926687856', 'Luis');
    boton('Subir al firmante 2').click();
    await refrescar();

    boton('Enviar al primero').click();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    let peticion!: TestRequest;
    await vi.waitFor(() => {
      peticion = http.expectOne(`${TEST_NATIVA_API_URL}/firma-turnos`);
    });

    const cuerpo = peticion.request.body;
    expect(cuerpo.firmantes.map((f: { nombres: string }) => f.nombres)).toEqual(['Luis', 'Ana']);
    expect(cuerpo.firmantes[0].celular).toBe('0991234567');
    expect(cuerpo.archivo).toHaveLength(1);
    expect(cuerpo.certificadoAcronimo).toBeUndefined();
    peticion.flush({ id: 'x' });
    expect(navegar).toHaveBeenCalledWith(['/solicitudes-turnos-docsigner']);
  });
});
