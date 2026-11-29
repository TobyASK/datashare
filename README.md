# DataShare

Application de partage de fichiers : un utilisateur connecté envoie un fichier et obtient un lien de téléchargement valable de 1 à 7 jours. La personne qui reçoit le lien n'a pas besoin de compte.

L'API est écrite en PHP avec Laravel et stocke ses données dans PostgreSQL. L'interface, dans `frontend/`, est écrite en Angular. Les deux échangent du JSON.

## Écrans

| Adresse | Accès | Contenu |
|---|---|---|
| / | public | accueil et envoi d'un fichier |
| /register | public | création de compte |
| /login | public | connexion |
| /files | connecté | historique et suppression |
| /share/{token} | public | informations et téléchargement d'un fichier partagé |

## Routes de l'API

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

- Mots de passe hachés avec bcrypt.
- Token JWT signé en HS256, valable 24 heures, lu uniquement dans l'en-tête `Authorization: Bearer`. L'interface le garde dans le navigateur et l'ajoute à chaque requête.
- Fichiers stockés dans `storage/app/uploads`, hors du dossier public, sous un nom UUID. Le nom d'origine ne sert qu'à l'affichage.
- Extensions exécutables refusées (`exe`, `bat`, `ps1`, `sh`, `js`, `jar` et autres).
- Jeton de partage de 32 octets aléatoires, soit 43 caractères.
- Un fichier d'un autre utilisateur renvoie 404, pour ne pas révéler son existence.

## Installation

Avec PHP, Composer, Node.js et Docker installés, le script d'installation crée le fichier `.env`, démarre PostgreSQL, installe les dépendances, applique les migrations et lance les tests de l'API :

```powershell
.\scripts\install.ps1
```

Pour installer à la main :

Copier `.env.example` vers `.env`, puis renseigner `DB_PASSWORD` et `JWT_SECRET` (32 caractères au moins). Ensuite, depuis le dossier du projet :

```powershell
composer install
php artisan key:generate
docker compose up -d
php artisan migrate
cd frontend
npm install
```

La taille maximale d'un fichier est de 1 Go. PHP doit l'autoriser : mettre `upload_max_filesize` et `post_max_size` à `1G` dans `php.ini`.

## Lancer

Dans un premier terminal, à la racine du projet :

```powershell
php artisan serve --port=8086
```

Dans un second terminal, dans `frontend` :

```powershell
npm start
```

Puis ouvrir http://localhost:4200. Le proxy Angular transmet les appels `/api` au port 8086.

La commande `php artisan files:purge-expired` supprime les fichiers expirés. Elle est planifiée chaque jour à 3 h, à condition que le planificateur de Laravel tourne :

```powershell
php artisan schedule:work
```

## Tests

À la racine du projet, sur SQLite en mémoire :

```powershell
php artisan test
```

Dans `frontend` :

```powershell
npx ng test --watch=false --browsers=ChromeHeadless
npx cypress run
```

Les tests de bout en bout (`cypress run`) ont besoin que l'API et l'interface tournent.

## Documents de suivi

- [TESTING.md](TESTING.md) : ce qui est testé et les résultats.
- [SECURITY.md](SECURITY.md) : audit des dépendances, mesures prises et limites.
- [PERF.md](PERF.md) : mesure de l'envoi et du téléchargement avec k6.
- [MAINTENANCE.md](MAINTENANCE.md) : mise à jour des dépendances et opérations courantes.

## Limite

L'envoi d'un fichier de 1 Go n'a pas été testé de bout en bout.

Les seuils de performance ne sont pas atteints avec `php artisan serve`, et aucune mesure n'a été faite derrière un vrai serveur web (voir PERF.md).
