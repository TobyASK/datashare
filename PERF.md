# Performance

Mesures du 29/11/2026 sur un poste Windows 11, tout en local. Le même test a été joué avec deux serveurs : `php artisan serve`, puis Nginx et PHP-FPM dans Docker.

## Résultat avec Nginx et PHP-FPM

Lancement : `docker compose --profile serveur up -d --build` (voir le README). PHP-FPM traite jusqu'à 10 requêtes en même temps.

| Opération | Médiane | 95e percentile | Seuil au 95e percentile |
|---|---|---|---|
| Envoi | 61 ms | 102 ms | 1 s, atteint |
| Téléchargement | 37 ms | 66 ms | 500 ms, atteint |

249 itérations, 498 vérifications réussies sur 498, aucune erreur HTTP. La sortie est dans `perf/k6-resultats.txt`. Deux autres passages donnent des 95e percentiles de 109 et 120 ms pour l'envoi, de 59 et 69 ms pour le téléchargement.

## Premier test, avec le serveur de développement

Le script `perf/k6-upload-download.js` simule 5 utilisateurs pendant 30 secondes. Chacun envoie un fichier de 1 Mo puis le télécharge. La sortie obtenue avec `php artisan serve` est dans `perf/k6-resultats-artisan-serve.txt`.

```powershell
k6 run -e BASE_URL=http://127.0.0.1:8086 perf\k6-upload-download.js
```

49 itérations, 98 vérifications réussies sur 98, aucune erreur HTTP.

| Opération | Médiane | 95e percentile | Seuil au 95e percentile |
|---|---|---|---|
| Envoi | 2,22 s | 2,95 s | 1 s, non atteint |
| Téléchargement | 537 ms | 1,46 s | 500 ms, non atteint |

Les seuils n'ont pas été relevés pour les faire passer.

## Journaux structurés

L'API écrit une ligne JSON par appel dans `storage/logs/metrics.log` (middleware `LogApiRequest`) : méthode, modèle de la route, statut, durée, taille de la requête et de la réponse. L'adresse réelle n'est pas écrite, pour que le jeton d'un lien n'apparaisse pas dans les journaux.

```json
{"message":"api_request","context":{"method":"POST","route":"/api/files","status":201,"duration_ms":168.4,"request_bytes":1048940,"response_bytes":236},"level_name":"INFO","datetime":"2026-11-29T15:04:20+00:00"}
```

Durées relevées dans ces journaux pendant le test de charge :

| Route | Appels | Médiane | 95e percentile |
|---|---|---|---|
| POST /api/files | 49 | 129 ms | 168 ms |
| GET /api/share/{token}/download | 49 | 65 ms | 93 ms |

La durée journalisée couvre le traitement par Laravel. Elle ne comprend ni l'attente avant ce traitement, ni la transmission du contenu téléchargé.

## Analyse

Avec `php artisan serve`, le traitement d'un envoi prenait environ 130 ms alors que le client attendait 2,2 s : ce serveur ne traite qu'une requête à la fois, et les cinq utilisateurs faisaient la queue. Avec Nginx et PHP-FPM, sur la même machine et avec le même script, les deux seuils sont atteints. Le code de l'application n'a pas changé.

## Temps selon la taille du fichier

Un seul utilisateur, un envoi puis un téléchargement.

| Taille | Envoi, artisan serve | Envoi, Nginx | Téléchargement, artisan serve | Téléchargement, Nginx |
|---|---|---|---|---|
| 1 Mo | 1,4 s | 0,07 s | 0,27 s | 0,04 s |
| 10 Mo | 2,5 s | 0,23 s | 0,29 s | 0,14 s |
| 100 Mo | 82,6 s | 2,5 s | 0,50 s | 0,90 s |
| 1 Go | échec | 74 à 294 s | non mesuré | 37 à 155 s |

Les contenus reçus sont identiques aux originaux. Un fichier de 1 Go et 1 octet est refusé (422). Un envoi de 1023 Mo à travers le proxy de développement Angular, donc par le même chemin que l'interface, a aussi réussi, en 80 s.

Avec `php artisan serve`, le temps d'envoi croît beaucoup plus vite que la taille. Un script PHP vide servi par ce même serveur met aussi 82 s à recevoir 100 Mo : la lenteur vient de lui, pas de l'application.

Avec Nginx, 1 Go passe, mais le temps varie beaucoup d'un essai à l'autre (trois essais directs). La cause n'a pas été analysée ; les écritures successives du fichier sur le disque virtuel de Docker Desktop, sur un disque presque plein, sont une piste.

## Interface : budget de performance

| Indicateur | Budget | Mesure |
|---|---|---|
| JavaScript et CSS au premier chargement, non compressés | 350 ko (erreur à 500 ko) | 289 ko, environ 83 ko compressés |
| Premier affichage de contenu (FCP) | 1,8 s | 128 à 652 ms |
| Chargement complet de la page | 2,5 s | 95 à 438 ms |

Le budget de poids est vérifié à chaque `npx ng build` (section `budgets` de `frontend/angular.json`). Les pages sont chargées à la demande : chacune pèse moins de 1,5 ko compressé.

Les temps ont été relevés dans Chrome sans interface avec l'API Performance du navigateur, trois fois sur les pages accueil, connexion et inscription, la version de production étant servie en local. Il n'y a ni latence réseau ni compression : ces valeurs sont plus favorables que sur un vrai réseau. Aucun audit Lighthouse n'a été lancé.

## Pistes

1. Analyser le temps de transfert d'un fichier de 1 Go, et laisser Nginx servir le fichier au téléchargement (`X-Accel-Redirect`).
2. Servir l'interface compilée avec une compression gzip ou Brotli.
3. Faire un audit Lighthouse sur le déploiement.
