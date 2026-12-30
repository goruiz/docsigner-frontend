import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import {
  envelope,
  provideTestingBase,
  TEST_API_URL,
  TEST_NATIVA_API_URL,
} from '../../../../testing/test-providers';
import { EnvioTurnos } from '../models/firma-turnos.models';
import { TurnosDetallePageComponent } from './turnos-detalle-page.component';

const URL_DETALLE = `${TEST_NATIVA_API_URL}/firma-turnos/e1`;

const envio = (cambios: Partial<EnvioTurnos> = {}): EnvioTurnos => ({
  id: 'e1',
  entidad: 'Contrato',
  codigo: 'CTR-1',
  estado: 'EnCurso',
  conSello: true,
  fechaIngreso: '2026-12-29T10:00:00',
  fechaVigencia: '2027-01-29T10:00:00',
  firmantes: [
    { orden: 1, nombre: 'Ana Pérez', email: 'ana@ejemplo.test', estado: 'Firmado' },
    {
      orden: 2,
      nombre: 'Luis Mora',
      email: 'luis@ejemplo.test',
      estado: 'EnTurno',
      urlFirma: 'http://x/firmar/2',
    },
  ],
  ...cambios,
});

describe('TurnosDetallePageComponent', () => {
  let fixture: ComponentFixture<TurnosDetallePageComponent>;
  let http: HttpTestingController;

  const texto = () =>
    (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';
  const boton = (etiqueta: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((b) =>
      b.textContent?.includes(etiqueta),
    );

  async function abrir(datos: EnvioTurnos) {
    TestBed.configureTestingModule({
      imports: [TurnosDetallePageComponent],
      providers: [
        ...provideTestingBase(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'e1' }) } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TurnosDetallePageComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`)
      .flush(
        envelope({
          usuarioId: 1,
          email: 'admin@test.example',
          permiso: { descripcion: 'Usuario' },
        }),
      );
    http.expectOne(URL_DETALLE).flush(datos);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('muestra quién firmó, a quién le toca y permite reenviarle el correo', async () => {
    await abrir(envio());

    expect(texto()).toContain('En curso');
    expect(texto()).toContain('Ana Pérez');
    expect(texto()).toContain('Le toca firmar');
    expect(texto()).toContain('Mostrando 1 a 2 de 2 registros');
    expect(boton('Descargar documento final')).toBeUndefined();

    boton('Reenviar correo')!.click();
    http.expectOne(`${URL_DETALLE}/reenviar`).flush(null);
    http.expectOne(URL_DETALLE).flush(envio());
  });

  it('completado ofrece descargar', async () => {
    await abrir(envio({ estado: 'Completada', documentoFinalId: 'f1' }));

    expect(boton('Reenviar correo')).toBeUndefined();
    boton('Descargar documento final')!.click();
    http.expectOne(`${URL_DETALLE}/documentos`).flush([]);
  });

  it('rechazado muestra el motivo', async () => {
    await abrir(
      envio({
        estado: 'Rechazada',
        firmantes: [
          {
            orden: 1,
            nombre: 'Ana',
            email: 'a@x.test',
            estado: 'Rechazado',
            motivoRechazo: 'Monto errado',
          },
        ],
      }),
    );

    expect(texto()).toContain('Motivo: Monto errado');
  });
});
