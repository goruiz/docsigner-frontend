import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {
  crearTokenDePrueba,
  provideTestingBase,
  stubMemoryLocalStorage,
} from '../../../testing/test-providers';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  beforeEach(() => stubMemoryLocalStorage());
  afterEach(() => vi.unstubAllGlobals());

  const crear = () => {
    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [...provideTestingBase(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(LoginPageComponent);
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
    return { raiz, escribir, enviar, http: TestBed.inject(HttpTestingController), fixture };
  };

  it('no llama a la API con el formulario inválido y muestra los errores', () => {
    const { raiz, escribir, enviar, http } = crear();
    enviar();

    http.expectNone(() => true);
    expect(raiz.textContent).toContain('Ingrese su usuario o correo.');
    expect(raiz.textContent).toContain('Ingrese su contraseña.');
  });

  it('muestra el mensaje del servidor cuando las credenciales fallan', () => {
    const { raiz, escribir, enviar, http, fixture } = crear();
    escribir('#login-email', 'ana@test.example');
    escribir('#login-contrasena', 'incorrecta');
    enviar();

    http
      .expectOne((r) => r.url.endsWith('/auth/login'))
      .flush(
        { mensaje: 'Correo o contraseña incorrectos.' },
        { status: 401, statusText: 'Unauthorized' },
      );
    fixture.detectChanges();

    expect(raiz.textContent).toContain('Correo o contraseña incorrectos.');
  });

  it('al entrar navega al inicio', () => {
    const { escribir, enviar, http } = crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    escribir('#login-email', 'ana@test.example');
    escribir('#login-contrasena', 'Clave-Segura-1');
    enviar();

    http
      .expectOne((r) => r.url.endsWith('/auth/login'))
      .flush({ token: crearTokenDePrueba(), expiraEn: '', usuario: { email: 'ana@test.example' } });

    expect(navegar).toHaveBeenCalledWith('/');
  });
});
