import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';

/**
 * Intercepteur HTTP : s'exécute sur chaque appel.
 *
 * 1. Ajoute "Authorization: Bearer <token>" si l'utilisateur est connecté.
 * 2. Si l'API répond 401 (token expiré ou invalide), déconnecte et renvoie vers la connexion.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Les routes /api/auth/* gèrent elles-mêmes leurs erreurs (mauvais mot de passe, etc.)
  const isAuthRoute = request.url.includes('/api/auth/');
  const token = auth.token;

  const outgoing = token && !isAuthRoute
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && token && !isAuthRoute) {
        auth.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
