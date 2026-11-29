import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from './api-errors';

function erreur(status: number): HttpErrorResponse {
  return new HttpErrorResponse({ status });
}

describe('errorMessage', () => {
  it('traduit le code 409 en message clair', () => {
    expect(errorMessage(erreur(409))).toBe('Ce compte existe déjà.');
  });

  it('utilise le message personnalisé quand il est fourni', () => {
    expect(errorMessage(erreur(401), { 401: 'Mot de passe incorrect.' })).toBe('Mot de passe incorrect.');
  });

  it('signale un serveur injoignable (statut 0)', () => {
    expect(errorMessage(erreur(0))).toContain('injoignable');
  });

  it('gère les erreurs qui ne viennent pas de HTTP', () => {
    expect(errorMessage(new Error('boom'))).toBe('Une erreur inattendue est survenue.');
  });
});
