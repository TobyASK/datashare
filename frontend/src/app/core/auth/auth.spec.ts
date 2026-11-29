import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('Authentification', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  const garde = () =>
    TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  function connecter(): void {
    auth.login('alice@example.com', 'motdepasse123').subscribe();
    http.expectOne('/api/auth/login').flush({ token: 'jeton', email: 'alice@example.com' });
  }

  it('garde le token après la connexion', () => {
    connecter();

    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.email()).toBe('alice@example.com');
    expect(localStorage.getItem('datashare.token')).toBe('jeton');
  });

  it('connecte aussi après une inscription', () => {
    auth.register('bob@example.com', 'motdepasse123').subscribe();
    http.expectOne('/api/auth/register').flush({ token: 't2', email: 'bob@example.com' });

    expect(auth.token).toBe('t2');
  });

  it('efface tout à la déconnexion', () => {
    connecter();
    auth.logout();

    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('datashare.token')).toBeNull();
  });

  it('ajoute le token aux appels de l’API', () => {
    connecter();
    TestBed.inject(HttpClient).get('/api/files').subscribe();

    const appel = http.expectOne('/api/files');
    expect(appel.request.headers.get('Authorization')).toBe('Bearer jeton');
    appel.flush([]);
  });

  it('déconnecte et renvoie à la connexion sur un 401', () => {
    connecter();
    const aller = spyOn(TestBed.inject(Router), 'navigate');
    TestBed.inject(HttpClient).get('/api/files').subscribe({ error: () => undefined });
    http.expectOne('/api/files').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isLoggedIn()).toBeFalse();
    expect(aller).toHaveBeenCalledWith(['/login']);
  });

  it('protège les pages privées', () => {
    expect(garde() instanceof UrlTree).toBeTrue();
    connecter();
    expect(garde()).toBeTrue();
  });
});
