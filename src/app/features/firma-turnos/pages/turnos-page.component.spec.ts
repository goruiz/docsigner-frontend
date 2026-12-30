import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {
  envelope,
  provideTestingBase,
  TEST_API_URL,
  TEST_NATIVA_API_URL,
} from '../../../../testing/test-providers';
import { TurnosPageComponent } from './turnos-page.component';

const PERMISOS = `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`;
const URL_USUARIOS = `${TEST_NATIVA_API_URL}/firma-turnos/usuarios?pagina=1&tamanoPagina=10`;
const URL_ENVIOS = `${TEST_NATIVA_API_URL}/firma-turnos?pagina=1&tamanoPagina=10`;

describe('TurnosPageComponent', () => {
  let fixture: ComponentFixture<TurnosPageComponent>;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const texto = () => el().textContent?.replace(/\s+/g, ' ') ?? '';

  async function refrescar() {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function abrir(perfil: 'Administrador' | 'Usuario') {
    TestBed.configureTestingModule({
      imports: [TurnosPageComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TurnosPageComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === PERMISOS)
      .flush(
        envelope({ usuarioId: 1, email: 'admin@test.example', permiso: { descripcion: perfil } }),
      );
    await refrescar();
  }

  afterEach(() => http.verify());

  it('al administrador le lista los usuarios, paginados, y abre el elegido', async () => {
    await abrir('Administrador');
    http.expectOne(URL_USUARIOS).flush({
      total: 1,
      pagina: 1,
      tamanoPagina: 10,
      elementos: [
        {
          usuarioId: 7,
          nombre: 'Vera Visor',
          email: 'vera@ejemplo.test',
          total: 3,
          pendientes: 2,
          completados: 1,
          noCompletados: 0,
        },
      ],
    });
    await refrescar();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    expect(texto()).toContain('Vera Visor');
    expect(texto()).toContain('Mostrando 1 a 1 de 1 registros');
    el().querySelector<HTMLElement>('tbody tr')!.click();
    expect(navegar).toHaveBeenCalledWith(['/solicitudes-turnos-docsigner/usuarios', 7]);
  });

  it('a un usuario le lista solo sus envíos y abre el detalle', async () => {
    await abrir('Usuario');
    http.expectOne(URL_ENVIOS).flush({
      total: 1,
      pagina: 1,
      tamanoPagina: 10,
      usuarioId: 1,
      elementos: [
        {
          id: 'e1',
          entidad: 'Contrato',
          codigo: 'CTR-1',
          estado: 'EnCurso',
          fechaIngreso: '2026-12-29T10:00:00',
          fechaVigencia: '2027-01-29T10:00:00',
          firmados: 1,
          totalFirmantes: 2,
        },
      ],
    });
    await refrescar();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    expect(texto()).toContain('1 de 2');
    expect(texto()).toContain('En curso');
    el().querySelector<HTMLElement>('tbody tr')!.click();
    expect(navegar).toHaveBeenCalledWith(['/solicitudes-turnos-docsigner/envios', 'e1']);
  });
});
