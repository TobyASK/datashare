# Maintenance

## Rythme

Les audits (`composer audit` et `npm audit`) se lancent chaque mois, et dès qu'une alerte apparaît. Les dépendances PHP et Angular se mettent à jour chaque trimestre. Un passage à une version majeure de Laravel ou d'Angular se prévoit une fois par an, sur une branche dédiée.

## Procédure de mise à jour

Créer une branche dédiée, puis lancer les deux audits.

Mettre à jour une seule dépendance à la fois. Cela permet de savoir laquelle a cassé quelque chose.

Lancer `php artisan test`, `npx ng test` et `npx cypress run`. Démarrer ensuite l'API et le front à la main et tester un envoi et un téléchargement.

Fusionner seulement si tous les tests passent.

## Points de vigilance

Après une mise à jour de Laravel, vérifier `bootstrap/app.php` et le middleware `jwt`.

Après une mise à jour de `firebase/php-jwt`, vérifier que le test du token falsifié passe encore dans AuthTest.

Le proxy Angular (`frontend/proxy.conf.json`) doit toujours pointer vers le port de l'API.

Le `php.ini` doit accepter des fichiers de 1 Go, avec `upload_max_filesize` et `post_max_size`. Ce réglage a été fait à la main sur cette machine et n'est pas dans le dépôt.

## Opérations courantes

Réinitialiser la base de développement :

```powershell
docker compose down -v
docker compose up -d
php artisan migrate
```

Purger les fichiers expirés à la main : `php artisan files:purge-expired`.

Changer la clé JWT : modifier `JWT_SECRET` dans `.env`. Les tokens existants deviennent alors invalides.
