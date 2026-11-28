# DataShare, version 2

API Laravel avec une base PostgreSQL. Cette version ajoute l'inscription, la connexion et les routes protégées par un token JWT. Elle n'a pas encore d'envoi de fichier ni d'interface.

## Routes

| Méthode et route | Accès | Réponse |
|---|---|---|
| GET /api/health | public | 200 si la base répond |
| POST /api/auth/register | public | 201 avec token et email, 409 si l'email existe, 422 si les données sont invalides |
| POST /api/auth/login | public | 200 avec token et email, 401 si les identifiants sont faux |
| GET /api/auth/me | token | 200 avec l'email, 401 sans token valide |

Le token est renvoyé dans la réponse et posé dans un cookie `HttpOnly` nommé `datashare_token`. La route `/api/auth/me` accepte le token dans l'en-tête `Authorization: Bearer` ou dans ce cookie.

## Choix

- Mots de passe hachés avec bcrypt (`Hash::make`).
- Email enregistré en minuscules, sans espaces autour.
- Token signé en HS256 avec `firebase/php-jwt`, valable 24 heures (`JWT_TTL_MINUTES`).
- `JWT_SECRET` doit faire au moins 32 caractères, sinon l'API refuse de traiter les requêtes d'authentification.
- Les erreurs de validation renvoient 422, la convention de Laravel.

## Installation

Copier `.env.example` vers `.env`, puis renseigner `DB_PASSWORD` et `JWT_SECRET`. Ensuite, depuis le dossier du projet :

```powershell
composer install
php artisan key:generate
docker compose up -d
php artisan migrate
```

Le fichier `.env` n'est pas versionné. Il contient le mot de passe de la base et la clé des tokens.

## Lancer

```powershell
php artisan serve
```

L'API répond sur http://127.0.0.1:8000. Pour la vérifier, ouvrir http://127.0.0.1:8000/api/health.

## Tests

```powershell
php artisan test
```

Les tests utilisent SQLite en mémoire, Docker n'est donc pas nécessaire. Ils couvrent la route de santé, l'inscription, la connexion et les accès refusés.
