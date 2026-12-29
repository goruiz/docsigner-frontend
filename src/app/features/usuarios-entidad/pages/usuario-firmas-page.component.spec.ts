import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { UsuarioFirmasPageComponent } from './usuario-firmas-page.component';

const solicitud = (entidad: string, situacion: string) => ({
  documentoId: null,
  identificacion: '0900000000',
  entidad,
  estado: situacion,
  situacion,
  fechaSolicitud: '2026-03-01T10:00:00',
  fechaFirma: null,
  motivoRechazo: null,
});

describe('UsuarioFirmasPageComponent', () => {
  async function abrir(solicitudes: unknown[]) {
    TestBed.configureTestingModule({
      imports: [UsuarioFirmasPageComponent],
      providers: [
        ...provideTestingBase(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } },
        },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(UsuarioFirmasPageComponent);
    fixture.detectChanges();
    const req = http.expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/Firmas`);
    expect(req.request.params.get('usuarioId')).toBe('7');
    req.flush(
      envelope({
        id: 7,
        nombres: 'Ana',
        apellidos: 'Paz',
        email: 'ana@test.example',
        perfil: 'Usuario',
        solicitudes,
      }),
    );
    await fixture.whenStable();
    fixture.detectChanges();
    http.verify();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('sin solicitudes: solo el mensaje, sin tarjetas ni tabla', async () => {
    const { host } = await abrir([]);
    expect(host.textContent).toContain('Este usuario no tiene solicitudes ni firmas.');
    expect(host.querySelector('.resumen')).toBeNull();
    expect(host.querySelector('table')).toBeNull();
  });

  it('muestra el usuario, el resumen y filtra al pulsar una tarjeta', async () => {
    const { fixture, host } = await abrir([
      solicitud('Fianzas', 'Firmada'),
      solicitud('Póliza', 'Pendiente'),
    ]);
    const filas = () => host.querySelectorAll('tbody tr').length;
    const tarjetas = Array.from(host.querySelectorAll<HTMLButtonElement>('.resumen__item'));
    expect(host.textContent).toContain('Ana Paz');
    expect(tarjetas.map((t) => t.querySelector('.resumen__total')!.textContent)).toEqual([
      '2',
      '1',
      '1',
      '0',
    ]);
    expect(filas()).toBe(2);

    tarjetas[1].click();
    fixture.detectChanges();
    expect(filas()).toBe(1);
    expect(host.querySelector('tbody')!.textContent).toContain('Fianzas');
  });

  it('pestaña "Firmas": solo las firmadas del usuario consultado', async () => {
    const { fixture, host } = await abrir([
      solicitud('Fianzas', 'Firmada'),
      solicitud('Póliza', 'Pendiente'),
    ]);
    const tabs = Array.from(host.querySelectorAll<HTMLElement>('p-tab'));
    expect(tabs.map((t) => t.textContent!.trim())).toEqual(['Solicitudes (2)', 'Firmas (1)']);

    tabs[1].click();
    fixture.detectChanges();
    expect(host.querySelector('.resumen')).toBeNull();
    expect(host.querySelectorAll('tbody tr').length).toBe(1);
  });
});
