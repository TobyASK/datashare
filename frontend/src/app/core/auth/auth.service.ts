import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface AuthResponse {
  token: string;
  email: string;
}

const TOKEN_KEY = 'datashare.token';
const EMAIL_KEY = 'datashare.email';

/**
 * Gère la connexion de l'utilisateur.
 *
 * Le token est gardé dans localStorage pour survivre au rechargement de la page.
 * Limite connue : un script malveillant exécuté sur la page pourrait le lire.
 * Les protections contre ce risque (CSP, pas de HTML non maîtrisé) sont dans le README.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly tokenSignal = signal<string | null>(readStorage(TOKEN_KEY));
  private readonly emailSignal = signal<string | null>(readStorage(EMAIL_KEY));

  readonly isLoggedIn = computed(() => this.tokenSignal() !== null);
  readonly email = this.emailSignal.asReadonly();

  get token(): string | null {
    return this.tokenSignal();
  }

  register(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/register', { email, password })
      .pipe(tap((response) => this.save(response)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/login', { email, password })
      .pipe(tap((response) => this.save(response)));
  }

  logout(): void {
    writeStorage(TOKEN_KEY, null);
    writeStorage(EMAIL_KEY, null);
    this.tokenSignal.set(null);
    this.emailSignal.set(null);
  }

  private save(response: AuthResponse): void {
    writeStorage(TOKEN_KEY, response.token);
    writeStorage(EMAIL_KEY, response.email);
    this.tokenSignal.set(response.token);
    this.emailSignal.set(response.email);
  }
}

// localStorage peut être indisponible (navigation privée, stockage bloqué) : on ne plante pas
function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Stockage indisponible : la session durera le temps de la page
  }
}
