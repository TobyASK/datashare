# Tests

## Plan de tests

| Fonctionnalité critique | Types de test | Critères d'acceptation |
|---|---|---|
| Inscription (US03) | intégration, unitaire front, bout en bout | 201 et token ; 409 si l'email existe ; 422 si email invalide ou mot de passe de moins de 8 caractères |
| Connexion (US04) | intégration, unitaire front, bout en bout | 200 et token ; 401 avec le même message que l'email existe ou non |
| Routes protégées | intégration, unitaire front | 401 sans token ou avec un token falsifié ; les pages privées renvoient à la connexion |
| Envoi (US01) | intégration, unitaire front, bout en bout | 201 et lien ; exécutable, fichier vide ou durée hors de 1 à 7 jours refusés |
| Téléchargement (US02) | intégration, unitaire front, bout en bout | contenu proposé en pièce jointe ; 404 si le lien est inconnu, 410 s'il est expiré |
| Historique (US05) | intégration, unitaire front | seuls les fichiers de l'utilisateur apparaissent, avec l'état du lien ; les expirés sur demande |
| Suppression (US06) | intégration, unitaire front | confirmation demandée ; 404 sur le fichier d'un autre ; le lien ne répond plus |
| Expiration (US10) | intégration | la commande de purge efface le fichier et sa ligne en base |
| Journalisation | intégration | une ligne par appel, sans le jeton du lien |

## Lancer les tests

```powershell
php artisan test
php artisan test --coverage --min=70
cd frontend
npx ng test --watch=false --browsers=ChromeHeadless --code-coverage
npx cypress run
```

La couverture de l'API demande l'extension PHP PCOV (ou Xdebug). Les tests Cypress demandent que l'API tourne sur le port 8086 et l'interface sur le port 4200.

## Résultats du 29/11/2026

| Suite | Résultat |
|---|---|
| API (PHPUnit) | 26 tests réussis, 59 assertions |
| Interface (Karma et Jasmine) | 41 tests réussis |
| Bout en bout (Cypress) | 3 scénarios réussis |

## Couverture

Seuil demandé : 70 %.

| Partie | Lignes | Branches | Fonctions |
|---|---|---|---|
| API | 97,9 % | non mesuré | 88 % |
| Interface | 94 % | 79 % | 93 % |

Rapport de couverture de l'API :

![Couverture de l'API](captures/couverture-api.png)

Rapport de couverture de l'interface :

![Couverture de l'interface](captures/couverture-interface.png)

Détail de l'API :

| Fichiers | Lignes |
|---|---|
| PurgeExpiredFiles, AuthController, ShareController | 100 % |
| AuthenticateJwt, LogApiRequest, User, StoredFile, AppServiceProvider | 100 % |
| FileController | 96,2 % |
| JwtService | 92,9 % |

Le rapport détaillé de l'interface est généré dans `frontend/coverage/`.

## Contrôles faits en plus le 29/11/2026

- Installation avec `scripts/install.ps1` sur un clone neuf du dépôt.
- Envoi et réception de fichiers de 1, 10 et 100 Mo : contenu identique à l'original.
- Expiration forcée en base puis purge : le lien répond 410, puis 404 après la purge.
- Avec Nginx et PHP-FPM : envoi et réception de 1 Go, contenu identique ; 1 Go et 1 octet refusé ; les 3 scénarios Cypress réussis.

## Limites

Les tests de l'API tournent sur SQLite en mémoire, alors que l'application utilise PostgreSQL.

L'envoi d'un fichier de 1 Go n'aboutit pas avec `php artisan serve` : il demande Nginx et PHP-FPM (voir PERF.md). Ce cas n'est pas automatisé.

La purge est testée par sa commande, pas par son déclenchement planifié.
