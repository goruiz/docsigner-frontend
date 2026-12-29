import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { envelope, provideTestingBase, TEST_API_URL } from '../../../../testing/test-providers';
import { EntidadFormComponent } from './entidad-form.component';

describe('EntidadFormComponent', () => {
  function abrir(idEntidad: string | null) {
    TestBed.configureTestingModule({
      imports: [EntidadFormComponent],
      providers: provideTestingBase(),
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(EntidadFormComponent);
    fixture.componentRef.setInput('idEntidad', idEntidad);
    fixture.detectChanges();
    http.expectOne(`${TEST_API_URL}/Entidad/Aplicaciones`).flush(envelope([]));
    return { http, component: fixture.componentInstance };
  }

  it('no envía nada si faltan datos obligatorios', () => {
    const { http, component } = abrir(null);
    component.guardar();
    http.verify();
  });

  it('crea una entidad', () => {
    const { http, component } = abrir(null);
    component.form.patchValue({ descripcion: 'Nueva', aplicacionId: 'app-1' });
    component.guardar();

    const req = http.expectOne(`${TEST_API_URL}/Entidad/Crear`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toMatchObject({ descripcion: 'Nueva', mesesVigencia: 12 });
  });

  it('carga la entidad y la actualiza con su id', () => {
    const { http, component } = abrir('e-1');
    http
      .expectOne((r) => r.url === `${TEST_API_URL}/Entidad/GetById`)
      .flush(
        envelope({ id: 'e-1', descripcion: 'Actual', aplicacionId: 'app-1', textoRechazo: null }),
      );
    component.guardar();

    const req = http.expectOne(`${TEST_API_URL}/Entidad/Actualizar`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toMatchObject({ id: 'e-1', descripcion: 'Actual', textoRechazo: '' });
  });
});
