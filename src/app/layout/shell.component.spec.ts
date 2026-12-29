import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  envelope,
  provideTestingBase,
  TEST_API_URL,
  TEST_NATIVA_API_URL,
} from '../../testing/test-providers';
import { HttpTestingController } from '@angular/common/http/testing';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  it('arma la navegación con el menú del perfil', async () => {
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === `${TEST_NATIVA_API_URL}/auth/menu`)
      .flush([
        {
          descripcion: 'Consulta de Solicitudes',
          icono: 'pi pi-search',
          ruta: '/consulta-solicitud',
        },
        { descripcion: 'Administración de usuarios', icono: 'pi pi-users', ruta: '/usuarios' },
      ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('nav a'),
    ) as HTMLAnchorElement[];
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Consulta de Solicitudes', '/consulta-solicitud'],
      ['Administración de usuarios', '/usuarios'],
    ]);
    expect(fixture.nativeElement.textContent).toContain('DocSigner');
  });

  it('muestra el rol del usuario según sus permisos', async () => {
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/UsuarioEntidad/ObtenerPermisosByEmail`)
      .flush(
        envelope({
          usuarioId: 2,
          email: 'admin@test.example',
          permiso: { descripcion: 'Usuario' },
        }),
      );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Usuario');
  });
});
