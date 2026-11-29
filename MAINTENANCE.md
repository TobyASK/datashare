# Maintenance

## Fréquence et risques

| Action | Fréquence | Risques à surveiller |
|---|---|---|
| `composer audit` et `npm audit` | chaque mois et à chaque alerte | faille connue laissée en place |
| Mises à jour mineures et correctives | chaque trimestre | changement de comportement non annoncé |
| Version majeure de Laravel ou d'Angular | une fois par an, sur une branche | configuration et API modifiées, extensions incompatibles |
| Version de PHP, Node.js et PostgreSQL | avant la fin de leur support | migration des données PostgreSQL, extensions PHP à réinstaller |

## Procédure de mise à jour

1. Créer une branche dédiée et lancer les deux audits.
2. Sauvegarder la base si PostgreSQL est concerné.
3. Mettre à jour une dépendance à la fois, pour savoir laquelle casse quelque chose.
4. Lancer `php artisan test`, `npx ng test`, `npx ng build` et `npx cypress run`.
5. Envoyer et télécharger un fichier à la main.
6. Fusionner seulement si tout passe. Sinon, revenir aux fichiers `composer.lock` et `package-lock.json` précédents.

## Points de vigilance

| Dépendance | À vérifier après mise à jour |
|---|---|
| Laravel | `bootstrap/app.php`, les middlewares d'authentification et de journalisation |
| firebase/php-jwt | le test du token falsifié |
| Angular | les budgets de `angular.json` et l'intercepteur |
| PostgreSQL | une version majeure ne relit pas le volume existant : exporter puis réimporter |

## Corriger un défaut

1. Reproduire le défaut, chercher l'appel dans `storage/logs/metrics.log` (statut, durée) puis l'erreur dans `storage/logs/laravel.log`.
2. Écrire un test qui échoue.
3. Corriger, puis relancer toutes les suites.
4. Commiter avec un message `fix: ...` et mettre à jour le document concerné.

## Opérations courantes

Sauvegarder la base et les fichiers envoyés (les deux vont ensemble) :

```powershell
docker exec datashare-php-db pg_dump -U datashare -f /tmp/datashare.sql datashare
docker cp datashare-php-db:/tmp/datashare.sql .
Copy-Item -Recurse storage\app\uploads sauvegarde-uploads
```

Réinitialiser la base de développement (les données sont perdues) :

```powershell
docker compose down -v
docker compose up -d
php artisan migrate
```

Purger les fichiers expirés : `php artisan files:purge-expired`. La purge quotidienne demande que le planificateur tourne (`php artisan schedule:work`, ou une tâche planifiée appelant `php artisan schedule:run` chaque minute).

Changer la clé JWT : modifier `JWT_SECRET` dans `.env`. Les tokens existants deviennent invalides.

Les journaux grossissent sans limite : les archiver ou les vider régulièrement.

## Avec Nginx et PHP-FPM

Les fichiers envoyés et les journaux sont dans des volumes Docker, et non dans le dossier `storage` du projet.

Après un changement de code ou de dépendance, reconstruire l'image : `docker compose --profile serveur up -d --build`. Les images de base se mettent à jour avec `docker compose --profile serveur build --pull`.

Purger les fichiers expirés (aucun planificateur n'est lancé dans cette configuration) :

```powershell
docker compose exec -u www-data api php artisan files:purge-expired
```

Sauvegarder les fichiers envoyés, ou lire le journal des appels :

```powershell
docker compose cp api:/var/www/storage/app/uploads sauvegarde-uploads
docker compose exec api tail -n 20 storage/logs/metrics.log
```
