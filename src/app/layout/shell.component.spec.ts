import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { envelope, provideTestingBase, TEST_API_URL } from '../../testing/test-providers';
import { HttpTestingController } from '@angular/common/http/testing';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  it('ofrece solo la navegación de solicitudes', async () => {
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('nav a'),
    ) as HTMLAnchorElement[];
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Consulta de Solicitudes', '/visualizador-solicitudes-docsigner'],
      ['Nueva solicitud', '/nueva-solicitud-docsigner'],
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
          permiso: { descripcion: 'Visualizador' },
        }),
      );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Visualizador');
  });
});
