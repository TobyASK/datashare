# Performance

## Mesure

Le script `perf/k6-upload-download.js` simule 5 utilisateurs pendant 30 secondes. Chacun envoie un fichier de 1 Mo, puis le télécharge. Les résultats bruts sont dans `perf/k6-resultats.txt`.

Sur cette mesure, 51 itérations complètes ont été réalisées, avec 0 % d'erreur HTTP et 102 vérifications réussies sur 102.

L'envoi prend 2,15 s en médiane et 2,53 s au 95e percentile. Le téléchargement prend 532 ms en médiane et 1,48 s au 95e percentile.

Les seuils fixés étaient de 1 s pour l'envoi et 500 ms pour le téléchargement, au 95e percentile. Les deux ne sont pas atteints. Je n'ai pas relevé les seuils pour les faire passer.

## Interprétation

Aucune requête n'échoue, mais le serveur répond lentement sous charge. La cause probable est `php artisan serve`, qui ne traite qu'une requête à la fois : les cinq utilisateurs se relaient.

Une mesure représentative demanderait PHP-FPM derrière Nginx ou Apache. Je n'ai pas fait cette mesure.

## Commande

```powershell
php artisan serve --port=8086
k6 run -e BASE_URL=http://127.0.0.1:8086 perf\k6-upload-download.js
```

## Journaux

Les journaux Laravel sont dans `storage/logs/laravel.log`. Ils ne sont pas au format structuré.
