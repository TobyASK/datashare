import { HttpErrorResponse } from '@angular/common/http';

/**
 * Transforme une erreur HTTP en message compréhensible.
 * Le back-end ne renvoie pas toujours un texte exploitable : on se base donc sur le code HTTP.
 * `overrides` permet de personnaliser le message pour un code donné (ex. 409 à l'inscription).
 */
export function errorMessage(error: unknown, overrides: Partial<Record<number, string>> = {}): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Une erreur inattendue est survenue.';
  }

  const custom = overrides[error.status];
  if (custom) {
    return custom;
  }

  switch (error.status) {
    case 0:
      return 'Serveur injoignable. Vérifiez que le back-end est lancé.';
    case 400:
    case 422:
      return 'Certaines informations sont invalides. Vérifiez le formulaire.';
    case 401:
      return 'Votre session a expiré. Reconnectez-vous.';
    case 404:
      return 'Élément introuvable.';
    case 409:
      return 'Ce compte existe déjà.';
    case 410:
      return 'Ce lien a expiré.';
    case 413:
      return 'Fichier trop volumineux (1 Go maximum).';
    default:
      return 'Le serveur a rencontré un problème. Réessayez plus tard.';
  }
}
