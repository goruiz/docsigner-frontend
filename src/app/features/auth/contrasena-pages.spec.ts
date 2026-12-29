import { HttpTestingController } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import {
  crearTokenDePrueba,
  provideTestingBase,
  stubMemoryLocalStorage,
} from '../../../testing/test-providers';
import { TOKEN_STORAGE_KEY } from '../../core/auth/auth.service';
import { CambiarContrasenaPageComponent } from './cambiar-contrasena-page.component';
import { OlvideContrasenaPageComponent } from './olvide-contrasena-page.component';
import { RestablecerContrasenaPageComponent } from './restablecer-contrasena-page.component';

describe('Pantallas de contraseña', () => {
  beforeEach(() => stubMemoryLocalStorage());
  afterEach(() => vi.unstubAllGlobals());

  const crear = <T>(componente: Type<T>, fragment: string | null = null) => {
    TestBed.configureTestingModule({
      imports: [componente],
      providers: [
        ...provideTestingBase(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { fragment, queryParamMap: new Map() } },
        },
      ],
    });
    const fixture = TestBed.createComponent(componente);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const escribir = (selector: string, valor: string) => {
      const input = raiz.querySelector(selector) as HTMLInputElement;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    };
    const enviar = () => {
      raiz.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { raiz, escribir, enviar, fixture, http: TestBed.inject(HttpTestingController) };
  };

  it('cambiar: no envía si la confirmación no coincide', () => {
    const { raiz, escribir, enviar, http } = crear(CambiarContrasenaPageComponent);
    escribir('#cambiar-actual', 'Temporal-123');
    escribir('#cambiar-nueva', 'Propia-Clave-3');
    escribir('#cambiar-confirmacion', 'Propia-Clave-4');
    enviar();

    http.expectNone(() => true);
    expect(raiz.textContent).toContain('Las contraseñas no coinciden.');
  });

  it('cambiar: guarda el token nuevo y entra al portal', () => {
    const { escribir, enviar, http } = crear(CambiarContrasenaPageComponent);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    escribir('#cambiar-actual', 'Temporal-123');
    escribir('#cambiar-nueva', 'Propia-Clave-3');
    escribir('#cambiar-confirmacion', 'Propia-Clave-3');
    enviar();

    const token = crearTokenDePrueba();
    const req = http.expectOne((r) => r.url.endsWith('/auth/cambiar-contrasena'));
    expect(req.request.body).toEqual({
      contrasenaActual: 'Temporal-123',
      contrasenaNueva: 'Propia-Clave-3',
    });
    req.flush({ token, expiraEn: '', usuario: { email: 'ana@test.example' } });

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe(token);
    expect(navegar).toHaveBeenCalledWith('/');
  });

  it('olvidé: muestra la confirmación del servidor', () => {
    const { raiz, escribir, enviar, http, fixture } = crear(OlvideContrasenaPageComponent);
    escribir('#olvide-email', 'ana@test.example');
    enviar();

    http
      .expectOne((r) => r.url.endsWith('/auth/olvide-contrasena'))
      .flush({ mensaje: 'Si el correo está registrado, recibirá un enlace.' });
    fixture.detectChanges();

    expect(raiz.textContent).toContain('Si el correo está registrado');
    expect(raiz.querySelector('#olvide-email')).toBeNull();
  });

  it('restablecer: envía el token del enlace y vuelve al login', () => {
    const { escribir, enviar, http } = crear(RestablecerContrasenaPageComponent, 'abc123');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    escribir('#restablecer-nueva', 'Propia-Clave-3');
    escribir('#restablecer-confirmacion', 'Propia-Clave-3');
    enviar();

    const req = http.expectOne((r) => r.url.endsWith('/auth/restablecer-contrasena'));
    expect(req.request.body).toEqual({ token: 'abc123', contrasenaNueva: 'Propia-Clave-3' });
    req.flush({ mensaje: 'ok' });

    expect(navegar).toHaveBeenCalledWith(['/login'], { queryParams: { restablecida: 1 } });
  });

  it('restablecer: sin token no muestra el formulario', () => {
    const { raiz } = crear(RestablecerContrasenaPageComponent);

    expect(raiz.textContent).toContain('El enlace está incompleto.');
    expect(raiz.querySelector('#restablecer-nueva')).toBeNull();
  });
});
