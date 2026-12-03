# Sécurité

## Analyse des dépendances (29/11/2026)

| Commande | Résultat |
|---|---|
| `composer audit` | aucune vulnérabilité connue |
| `npm audit --omit=dev` (dans `frontend`) | 0 vulnérabilité dans les paquets livrés |
| `npm audit` (dans `frontend`) | 16 vulnérabilités modérées |

Les 16 vulnérabilités concernent les outils de développement et de compilation, qui ne sont pas livrés au navigateur. La correction proposée par npm impose un changement de version majeure d'Angular. Elle n'est pas appliquée ; la décision est à revoir à chaque audit.

## Ce que fait l'application

- Mots de passe hachés avec bcrypt.
- Tokens JWT signés en HS256, valables 24 heures. La clé `JWT_SECRET` (32 caractères au moins) est lue dans `.env`. Un token falsifié, expiré ou mal formé est refusé.
- Chaque requête sur un fichier filtre sur le propriétaire. Le fichier d'un autre renvoie 404, pour ne pas confirmer qu'il existe.
- La connexion renvoie le même message que l'email existe ou non.
- Les liens de partage contiennent 32 octets aléatoires, soit 43 caractères.
- Les fichiers sont stockés sous un UUID, sur un disque hors du dossier public. Seul le nom de base du fichier d'origine est conservé.
- Les extensions exécutables sont refusées par l'API et par le formulaire.
- Le téléchargement est proposé en pièce jointe.
- Les requêtes passent par Eloquent, avec des paramètres liés.
- Le journal des appels (`metrics.log`) ne contient ni mot de passe, ni token, ni jeton de partage. Ce n'est pas le cas du journal d'accès de Nginx (voir les limites).
- Le port PostgreSQL n'écoute que sur 127.0.0.1. Le fichier `.env` n'est pas versionné.

## Faille trouvée et corrigée

Le filtre des extensions acceptait un nom terminé par un point, comme `virus.exe.`. Windows retire ce point à l'enregistrement : la personne qui téléchargeait pouvait obtenir un exécutable. Les points et espaces de fin sont désormais retirés avant le contrôle. Des tests couvrent ce cas côté API et côté interface.

## Limites connues

- Le filtre repose sur l'extension, pas sur le contenu : un exécutable renommé est accepté. Les fichiers ne sont pas analysés par un antivirus.
- Le nombre de tentatives de connexion n'est pas limité.
- Un token reste valable jusqu'à son expiration, même après la déconnexion.
- Le token est gardé dans `localStorage` : un script injecté dans la page pourrait le lire.
- Les en-têtes de sécurité HTTP (Content-Security-Policy, HSTS) ne sont pas configurés.
- `APP_DEBUG=true` dans `.env.example` convient au développement seulement : à passer à `false` en production, avec HTTPS.
- Le journal d'accès de Nginx enregistre l'adresse des liens, donc leur jeton : à masquer avant toute mise en ligne.
- `php artisan serve` est un serveur de développement. La configuration Nginx fournie désactive le mode débogage, mais reste en HTTP, sur 127.0.0.1 seulement.
