# DataShare, version 3

API Laravel avec une base PostgreSQL. Cette version ajoute l'envoi de fichiers, l'historique, la suppression, le lien de partage et la purge des fichiers expirés. Elle n'a pas encore d'interface.

## Routes

| Méthode et route | Accès | Réponse |
|---|---|---|
| GET /api/health | public | 200 si la base répond |
| POST /api/auth/register | public | 201 avec token et email, 409 si l'email existe, 422 si les données sont invalides |
| POST /api/auth/login | public | 200 avec token et email, 401 si les identifiants sont faux |
| GET /api/auth/me | token | 200 avec l'email, 401 sans token valide |
| POST /api/files | token | 201 avec le fichier et son jeton de partage, 422 si le fichier est vide, interdit ou si la durée est hors limites |
| GET /api/files | token | 200 avec les fichiers encore valides de l'utilisateur |
| DELETE /api/files/{id} | token | 204, 404 si le fichier n'appartient pas à l'utilisateur |
| GET /api/share/{token} | public | 200 avec nom, taille, type et expiration, 404, 410 si le lien a expiré |
| GET /api/share/{token}/download | public | 200 avec le fichier, 404, 410 |

L'envoi se fait en `multipart/form-data`, avec les champs `file` et `expirationDays` (1 à 7, 7 par défaut).

## Choix

- Mots de passe hachés avec bcrypt. Token JWT signé en HS256, valable 24 heures, accepté dans l'en-tête `Authorization: Bearer` ou dans le cookie `HttpOnly` `datashare_token`.
- Fichiers stockés dans `storage/app/uploads`, hors du dossier public, sous un nom UUID. Le nom d'origine ne sert qu'à l'affichage.
- Extensions exécutables refusées (`exe`, `bat`, `ps1`, `sh`, `js`, `jar` et autres).
- Jeton de partage de 32 octets aléatoires, soit 43 caractères.
- Un fichier d'un autre utilisateur renvoie 404, pour ne pas révéler son existence.

## Installation

Copier `.env.example` vers `.env`, puis renseigner `DB_PASSWORD` et `JWT_SECRET` (32 caractères au moins). Ensuite, depuis le dossier du projet :

```powershell
composer install
php artisan key:generate
docker compose up -d
php artisan migrate
```

La taille maximale d'un fichier est de 1 Go. PHP doit l'autoriser : mettre `upload_max_filesize` et `post_max_size` à `1G` dans `php.ini`.

## Lancer

```powershell
php artisan serve
```

L'API répond sur http://127.0.0.1:8000.

La commande `php artisan files:purge-expired` supprime les fichiers expirés. Elle est planifiée chaque jour à 3 h, à condition que le planificateur de Laravel tourne :

```powershell
php artisan schedule:work
```

## Tests

```powershell
php artisan test
```

24 tests, sur SQLite en mémoire. Ils couvrent l'authentification, l'envoi, les refus, l'historique, la suppression, le lien public, son expiration et la purge.

## Limite

L'envoi d'un fichier de 1 Go n'a pas été testé de bout en bout.
