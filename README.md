# DataShare

Application de partage de fichiers : un utilisateur connecté envoie un fichier et obtient un lien de téléchargement valable de 1 à 7 jours. La personne qui reçoit le lien n'a pas besoin de compte.

L'API est écrite en PHP avec Laravel et stocke ses données dans PostgreSQL. L'interface, dans `frontend/`, est écrite en Angular. Les deux échangent du JSON.

## Écrans

| Adresse | Accès | Contenu |
|---|---|---|
| / | public | accueil et envoi d'un fichier |
| /register | public | création de compte |
| /login | public | connexion |
| /files | connecté | historique avec l'état des liens, suppression |
| /share/{token} | public | informations et téléchargement d'un fichier partagé |

## Routes de l'API

| Méthode et route | Accès | Réponse |
|---|---|---|
| GET /api/health | public | 200 si la base répond |
| POST /api/auth/register | public | 201 avec token et email, 409 si l'email existe, 422 si les données sont invalides |
| POST /api/auth/login | public | 200 avec token et email, 401 si les identifiants sont faux |
| GET /api/auth/me | token | 200 avec l'email, 401 sans token valide |
| POST /api/files | token | 201 avec le fichier et son jeton de partage, 422 si le fichier est vide, interdit ou si la durée est hors limites |
| GET /api/files | token | 200 avec les fichiers encore valides de l'utilisateur ; `?expired=1` ajoute les expirés pas encore purgés |
| DELETE /api/files/{id} | token | 204, 404 si le fichier n'appartient pas à l'utilisateur |
| GET /api/share/{token} | public | 200 avec nom, taille, type et expiration, 404, 410 si le lien a expiré |
| GET /api/share/{token}/download | public | 200 avec le fichier, 404, 410 |

L'envoi se fait en `multipart/form-data`, avec les champs `file` et `expirationDays` (1 à 7, 7 par défaut). Le contrat complet est décrit dans [openapi.yaml](openapi.yaml).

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

La taille maximale d'un fichier est de 1 Go. PHP doit l'autoriser dans `php.ini` : `upload_max_filesize = 1G` et `post_max_size = 1100M`, car la requête est un peu plus grande que le fichier. Le script d'installation ne modifie pas `php.ini`.

Il faut aussi l'extension `pdo_pgsql` de PHP, et `pdo_sqlite` pour les tests.

## Lancer

Lancement rapide, après l'installation :

```powershell
.\scripts\start.ps1
```

Le script démarre PostgreSQL, applique les migrations, ouvre l'API et l'interface dans deux fenêtres PowerShell, puis le navigateur sur http://localhost:4200.

Ou à la main. Dans un premier terminal, à la racine du projet :

```powershell
php artisan serve --port=8086
```

Dans un second terminal, dans `frontend` :

```powershell
npm start
```

Puis ouvrir http://localhost:4200. Le proxy Angular transmet les appels `/api` au port 8086.

### Avec Nginx et PHP-FPM

`php artisan serve` suffit pour développer, mais ne traite qu'une requête à la fois. Pour les gros fichiers et les performances, l'API peut être servie par Nginx et PHP-FPM dans Docker, à la place de `php artisan serve` et sur le même port. Après l'installation :

```powershell
docker compose --profile serveur up -d --build
docker compose exec -u www-data api php artisan migrate --force
```

L'interface se lance comme avant. L'image reprend le dossier `vendor` du projet et doit être reconstruite après un changement de code. Les fichiers envoyés sont alors gardés dans un volume Docker : ne pas alterner entre les deux serveurs sur la même base, les fichiers de l'un ne sont pas visibles par l'autre. Pour arrêter :

```powershell
docker compose --profile serveur down
```

### Fichiers expirés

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

- [TESTING.md](TESTING.md) : plan de tests, résultats et couverture.
- [SECURITY.md](SECURITY.md) : audit des dépendances, mesures prises et limites.
- [PERF.md](PERF.md) : test de charge, journaux et budget de l'interface.
- [MAINTENANCE.md](MAINTENANCE.md) : mise à jour des dépendances et opérations courantes.

## Limites

Avec `php artisan serve`, les gros fichiers passent très lentement (82 s pour 100 Mo sur le poste de mesure), un envoi de 1 Go n'aboutit pas et les seuils de performance ne sont pas atteints. Utiliser Nginx et PHP-FPM dans ces cas (voir PERF.md).

La configuration Nginx est en HTTP, sur la machine locale seulement : elle n'est pas prête pour une mise en ligne.
