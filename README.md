# DataShare, version 1

Squelette de l'application : une API Laravel, une base PostgreSQL dans Docker et une route de contrôle. Cette version n'a pas encore d'inscription, d'envoi de fichier ni d'interface.

## Contenu

- Laravel 13 sur PHP 8.3 ou plus récent (voir `composer.json`).
- La table `users`, créée par la migration `0001_01_01_000000_create_users_table.php`.
- La route `GET /api/health`, qui répond `{"status":"ok"}` si la base répond.
- `docker-compose.yml`, qui lance PostgreSQL 16 sur 127.0.0.1, port 5432.
- Le test `tests/Feature/HealthTest.php`, avec les deux tests fournis par Laravel.

## Installation

Copier `.env.example` vers `.env`, puis remplacer les lignes de base de données :

```
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=datashare
DB_USERNAME=datashare
DB_PASSWORD=un-mot-de-passe-au-choix
```

Ensuite, depuis le dossier du projet :

```powershell
composer install
php artisan key:generate
docker compose up -d
php artisan migrate
```

Le fichier `.env` n'est pas versionné. Il contient le mot de passe de la base.

## Lancer

```powershell
php artisan serve
```

Puis ouvrir http://127.0.0.1:8000/api/health. La réponse attendue est `{"status":"ok"}`.

## Tests

```powershell
php artisan test
```

Les tests utilisent SQLite en mémoire, Docker n'est donc pas nécessaire. Résultat dans cette version : 3 tests réussis.

## Hors périmètre de cette version

Inscription, connexion, envoi et partage de fichiers, suppression et interface Angular. Ces éléments arrivent dans les versions suivantes.
