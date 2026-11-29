# Tests

## Ce qui est testé

Inscription : un compte est créé (201), un email déjà utilisé donne 409, une donnée invalide donne 422. Couvert par AuthTest et par le test de bout en bout.

Connexion : un bon mot de passe renvoie un token (200), un mauvais mot de passe renvoie 401. Couvert par AuthTest et par le test de bout en bout.

Routes protégées : sans token valide, l'API répond 401. Couvert par AuthTest et FileTest.

Envoi (US01) : le fichier est stocké et un lien est créé (201). Un exécutable est refusé (422), et une durée hors de 1 à 7 jours aussi. Couvert par FileTest et par le test de bout en bout.

Téléchargement par lien (US02) : le contenu est identique à l'original. Un lien inconnu renvoie 404, un lien expiré 410. Couvert par FileTest et par le test de bout en bout.

Historique (US05) : la liste ne montre que les fichiers de l'utilisateur encore valides. Couvert par FileTest.

Suppression (US06) : supprimer le fichier d'un autre utilisateur renvoie 404. Couvert par FileTest.

Expiration (US10) : la commande `files:purge-expired` supprime les fichiers expirés. Couvert par FileTest. Le test vérifie la commande, pas le déclenchement planifié.

## Résultats

| Suite | Commande | Résultat |
|---|---|---|
| API PHP | `php artisan test` | 23 tests réussis |
| Couverture de l'API | `php artisan test --coverage --min=70` | 97,7 % des lignes |
| Angular | `npx ng test --watch=false --browsers=ChromeHeadless` | 8 tests réussis |
| Bout en bout | `npx cypress run` (dans `frontend`) | 3 scénarios réussis |

## Limites

Les tests de l'API tournent sur SQLite en mémoire. La production utilise PostgreSQL, donc certains écarts de comportement SQL pourraient passer inaperçus.

Le téléversement d'un fichier de 1 Go n'est pas testé de bout en bout.

La purge planifiée n'est pas testée avec le planificateur système. Seule la commande l'est.
