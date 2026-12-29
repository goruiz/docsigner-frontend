import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTestingBase, TEST_NATIVA_API_URL } from '../../../../testing/test-providers';
import { EnvioTurnos } from '../models/firma-turnos.models';
import { TurnosPageComponent } from './turnos-page.component';

const URL_LISTA = `${TEST_NATIVA_API_URL}/firma-turnos?pagina=1&tamanoPagina=10`;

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

describe('TurnosPageComponent', () => {
  let fixture: ComponentFixture<TurnosPageComponent>;
  let http: HttpTestingController;

  const texto = () =>
    (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';
  const boton = (etiqueta: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((b) =>
      b.textContent?.includes(etiqueta),
    );

  async function abrir(elementos: EnvioTurnos[]) {
    TestBed.configureTestingModule({
      imports: [TurnosPageComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TurnosPageComponent);
    fixture.detectChanges();
    http
      .expectOne(URL_LISTA)
      .flush({ total: elementos.length, pagina: 1, tamanoPagina: 10, elementos });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('muestra quién firmó, a quién le toca y permite reenviarle el correo', async () => {
    await abrir([envio()]);

    expect(texto()).toContain('En curso');
    expect(texto()).toContain('Ana Pérez');
    expect(texto()).toContain('Le toca firmar');
    expect(boton('Descargar documento final')).toBeUndefined();

    boton('Reenviar correo')!.click();
    http.expectOne(`${TEST_NATIVA_API_URL}/firma-turnos/e1/reenviar`).flush(null);
    http
      .expectOne(URL_LISTA)
      .flush({ total: 1, pagina: 1, tamanoPagina: 10, elementos: [envio()] });
  });

  it('completado ofrece descargar; rechazado muestra el motivo', async () => {
    await abrir([
      envio({ estado: 'Completada', documentoFinalId: 'f1' }),
      envio({
        id: 'e2',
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
    ]);

    expect(boton('Descargar documento final')).toBeDefined();
    expect(boton('Reenviar correo')).toBeUndefined();
    expect(texto()).toContain('Motivo: Monto errado');
  });

  it('sin envíos lo explica', async () => {
    await abrir([]);
    expect(texto()).toContain('Todavía no ha enviado documentos por turnos');
  });
});
