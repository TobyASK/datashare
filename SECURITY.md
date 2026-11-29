# Sécurité

## Dépendances

`composer audit` ne remonte aucune vulnérabilité connue pour les paquets PHP.

`npm audit` remonte 16 failles de gravité modérée. Elles viennent des outils de build d'Angular (@angular/cli), pas de l'application livrée. La correction proposée par npm consiste à revenir à une version majeure plus ancienne d'Angular. Je ne l'ai pas appliquée pour cette raison.

## Ce que fait l'application

Les mots de passe sont hachés avec bcrypt et ne sont jamais stockés en clair.

Les tokens JWT sont signés en HS256. La clé `JWT_SECRET` fait au moins 32 caractères et se lit dans `.env`. Un token falsifié, expiré ou mal formé est refusé.

Chaque requête sur un fichier filtre sur le propriétaire. Un utilisateur qui demande le fichier d'un autre reçoit un 404, et non un 403, pour ne pas confirmer que le fichier existe.

Les liens de partage contiennent 32 octets aléatoires encodés en base64 URL-safe, soit 43 caractères. Ils ne peuvent pas être devinés.

Le fichier est stocké sous un UUID. Le nom d'origine ne sert qu'à l'affichage, et seul son nom de base est gardé, ce qui empêche la traversée de dossiers.

Les extensions exécutables sont refusées, à la fois par l'API et par le formulaire Angular. Le refus côté Angular est un confort pour l'utilisateur. La vraie barrière est celle de l'API.

Les fichiers sont stockés sur un disque privé, hors du dossier public : aucun fichier n'est accessible directement par URL.

Les requêtes passent par Eloquent, qui utilise des requêtes paramétrées.

La connexion renvoie le même message que l'email existe ou non, pour ne pas révéler les comptes présents.

Le fichier `.env` contient la clé JWT et le mot de passe de la base. Il ne doit pas être versionné.

## Limites connues

Un token reste valide jusqu'à son expiration, soit 24 heures. Il n'existe pas de liste de révocation.

Rien ne limite le nombre de tentatives de connexion. Un script peut donc essayer des mots de passe en boucle.

Les fichiers ne sont pas analysés par un antivirus.

Les en-têtes de sécurité HTTP (Content-Security-Policy, HSTS) ne sont pas configurés.

Le token est gardé dans `localStorage`. Un script injecté dans la page pourrait le lire. Un cookie `HttpOnly` serait plus sûr, mais demande plus de travail sur l'API.

`php artisan serve` est un serveur de développement. Il ne doit pas servir l'application en production.
