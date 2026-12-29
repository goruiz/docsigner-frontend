import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import {
  TEST_API_URL,
  TEST_ENV,
  crearTokenDePrueba,
  stubMemoryLocalStorage,
} from '../../../testing/test-providers';
import { APP_CONFIG } from '../config/app-config';
import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService, TOKEN_STORAGE_KEY } from './auth.service';

describe('Sesión', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    stubMemoryLocalStorage();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: APP_CONFIG, useValue: TEST_ENV },
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('guarda el token al iniciar sesión', () => {
    const token = crearTokenDePrueba();
    auth.login('ana@test.example', 'Clave-Segura-1').subscribe();

    http
      .expectOne((r) => r.url.endsWith('/auth/login'))
      .flush({ token, expiraEn: '', usuario: { email: 'ana@test.example' } });

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe(token);
    expect(auth.token).toBe(token);
  });

  it('con contraseña temporal solo deja ir a cambiarla', () => {
    const entrar = (debeCambiarContrasena: boolean) => {
      auth.login('ana@test.example', 'x').subscribe();
      http
        .expectOne((r) => r.url.endsWith('/auth/login'))
        .flush({
          token: crearTokenDePrueba(),
          expiraEn: '',
          usuario: { email: 'ana@test.example', debeCambiarContrasena },
        });
    };
    const guard = () =>
      TestBed.runInInjectionContext(() =>
        authGuard(
          {} as ActivatedRouteSnapshot,
          { url: '/gestion-usuarios' } as RouterStateSnapshot,
        ),
      );

    entrar(true);
    expect(String(guard())).toBe('/cambiar-contrasena?returnUrl=%2Fgestion-usuarios');

    entrar(false);
    expect(guard()).toBe(true);
  });

  it('descarta un token caducado o ilegible', () => {
    for (const token of [crearTokenDePrueba(-60), 'basura']) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      expect(auth.token).toBeNull();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    }
  });

  it('envía el token solo a la API propia', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, crearTokenDePrueba());
    const cliente = TestBed.inject(HttpClient);
    cliente.get(`${TEST_API_URL}/Estado/Buscar`).subscribe();
    cliente.get('https://otro.example/datos').subscribe();

    const propia = http.expectOne(`${TEST_API_URL}/Estado/Buscar`);
    const ajena = http.expectOne('https://otro.example/datos');
    expect(propia.request.headers.get('Authorization')).toMatch(/^Bearer /);
    expect(ajena.request.headers.has('Authorization')).toBe(false);
  });

  it('ante un 401 cierra la sesión y lleva al login', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, crearTokenDePrueba());
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(HttpClient)
      .get(`${TEST_API_URL}/Estado/Buscar`)
      .subscribe({ error: () => undefined });

    http
      .expectOne(`${TEST_API_URL}/Estado/Buscar`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login'], expect.anything());
  });
});
