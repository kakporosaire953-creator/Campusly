# Backend Campusly — authentification

> **Statut réel** : l’authentification fonctionne côté serveur (comptes,
> sessions, mots de passe, anti-force-brute et réinitialisation).
> Les autres modules (quiz, notifications,
> compositions, forum, crédits…) gardent encore un fonctionnement local
> explicite, sans données fictives, et migreront module par module.
> Aucune donnée de démonstration n’est servie aux visiteurs.

## Architecture

```
Navigateur ──fetch (credentials: include)──▶ app/api/auth/*/route.ts
                                                  │
                                                  ▼
                                          server/auth.ts        (logique métier)
                                          server/http.ts        (enveloppe, cookie, garde origine)
                                                  │
                                                  ▼
                                     data/campusly-db.json      (socle local, voir plus bas)
```

| Fichier | Rôle |
|---|---|
| `server/auth.ts` | Inscription, connexion, sessions, profil (liste blanche), activation enseignant `pending`, mot de passe, suppression, compteurs. Aucun import navigateur. |
| `server/http.ts` | Enveloppe `{ ok, data } / { ok, error }`, cookie de session, résolution de session, contrôle d’origine anti-CSRF. |
| `app/api/auth/*/route.ts` | Route handlers Next.js (runtime Node), adaptateurs minces. |
| `services/api/client.ts` | Client HTTP du frontend (`HttpApiClient`) : déplie l’enveloppe, convertit les échecs en `ApiError`. |
| `services/authService.ts` | Client utilisé par l’interface ; ne stocke aucun compte localement. Efface les anciennes clés locales de l’ère pré-backend au premier accès. |

## Sécurité

- **Mots de passe** : scrypt paramétré et versionné dans le haché
  (`scrypt$v1$N$r$p$sel$haché`, `node:crypto`) + sel aléatoire par compte ;
  jamais en clair, jamais renvoyés par l’API. Politique : 8 à 128
  caractères. Les anciens hachés non versionnés restent vérifiables.
- **Anti-force-brute** (compteurs persistés dans la base, par IP) :
  5 échecs de connexion (15 min) bloquent l’identifiant 15 minutes
  (`429 RATE_LIMITED`) ; 10 inscriptions/heure par IP ; 5 demandes de
  réinitialisation/heure par identifiant. La connexion vérifie toujours
  un haché factice si le compte n’existe pas (pas d’énumération par timing).
- **Réinitialisation** : demande générique (`{ sent: true }` même si le
  compte n’existe pas) ; jeton aléatoire à usage unique, SHA-256 stocké,
  valide 1 heure, sessions du compte invalidées à la confirmation.
  Aucun fournisseur d’e-mail n’est encore branché : le serveur journalise
  le lien (`[campusly] Réinitialisation demandée…`) pour remise au
  titulaire par le secrétariat (e-mail/WhatsApp). Le jeton n’est jamais
  renvoyé par l’API.
- **Sessions** : jeton opaque aléatoire (32 octets) ; seul son SHA-256 est
  stocké en base. Cookie `campusly_session`, `httpOnly`, `SameSite=Lax`,
  `Secure` en production, expiration 30 jours.
- **CSRF** : les mutations vérifient l’en-tête `Origin` quand il est présent
  et refusent tout contexte `Sec-Fetch-Site: cross-site`.
- **Cache** : toutes les réponses d’authentification sont en
  `Cache-Control: no-store`.
- **Profil** : mise à jour par liste blanche — `role` et `credits` ne sont
  jamais modifiables par le client ; l’XP est accepté mais le niveau est
  recalculé côté serveur.
- **Changement de mot de passe** : l’actuel est vérifié ; les autres sessions
  du compte sont invalidées, la courante reste active.
- **Admin** : aucun admin ne peut s’auto-inscrire ; les compteurs
  (`/api/auth/admin/counts`) exigent un compte `role: "admin"` créé
  directement dans la base par l’exploitant.

## Données

- Fichier : `$CAMPUSLY_DATA_DIR/campusly-db.json`
  (défaut `./data/campusly-db.json`), dossier ignoré par Git.
- Écritures atomiques (fichier temporaire + renommage).
- **Base illisible = jamais de repartie à vide** : le fichier fautif est
  copié en `campusly-db.json.corrupt-<horodatage>`, l’erreur est
  journalisée et l’API répond `500` jusqu’à réparation — aucun compte
  n’est silencieusement perdu.
- Sauvegarde : copier le fichier JSON (arrêter le serveur ou copier pendant
  une écriture atomique — le renommage garantit un fichier complet).
- **Production** : ce socle convient à une seule instance. La migration vers
  une base gérée (Cloudflare D1 ou PostgreSQL) ne touchera que la section
  « Persistance » de `server/auth.ts` (`readDatabase`/`writeDatabase`) ;
  routes, logique et frontend resteront inchangés.

## Endpoints

| Méthode | Route | Auth | Rôle |
|---|---|---|---|
| POST | `/api/auth/register` | — | Crée le compte (étudiant/enseignant), pose la session. `201` |
| POST | `/api/auth/login` | — | E-mail ou matricule + mot de passe. |
| POST | `/api/auth/logout` | cookie | Invalide la session serveur, efface le cookie. |
| GET | `/api/auth/session` | cookie | `{ user, expiresAt }` ou `user: null`. |
| PATCH | `/api/auth/me` | session | Met à jour le profil (liste blanche). |
| POST | `/api/auth/password` | session | `{ currentPassword, newPassword }`. |
| POST | `/api/auth/password-reset` | — | Demande de réinitialisation (réponse générique). |
| POST | `/api/auth/password-reset/confirm` | — | `{ token, newPassword }` — usage unique, 1 h. |
| POST | `/api/auth/teacher-activation` | session | Passe le compte enseignant en `pending`. |
| DELETE | `/api/auth/account` | session | Supprime le compte et ses sessions. |
| GET | `/api/auth/admin/counts` | admin | Compteurs réels des comptes. |

Erreurs : enveloppe `{ ok: false, error: { code, message, fields? } }` —
`400 VALIDATION` (champs par formulaire dans `fields`), `401 UNAUTHENTICATED`,
`403 FORBIDDEN`, `409 CONFLICT` (doublon e-mail/matricule),
`429 RATE_LIMITED` (trop de tentatives).

## Lancer et vérifier

```bash
cp .env.example .env.local   # ajuste CAMPUSLY_DATA_DIR si besoin
npm install
npm run build
npm run start                # http://localhost:3000

# Inscription puis session (le cookie est conservé par le fichier jar)
curl -s -c cookies.txt -H 'content-type: application/json' \
  -d '{"prenom":"Awa","nom":"Diop","email":"awa@uac.bj","password":"mot-de-passe","role":"learner","matricule":"12345678","faculty":"FAST","department":"Mathématiques"}' \
  http://localhost:3000/api/auth/register
curl -s -b cookies.txt http://localhost:3000/api/auth/session
```

## Quiz jusqu’à 500 questions

La page Révision accepte **1 à 500 questions** par série (interface +
validation serveur du service). Les questions viennent de la banque
Campusly (`services/data/quizzes.ts`, par matière) ; au-delà de la banque,
les passages se répètent avec les options remélangées — aucun énoncé
n’est inventé, et une matière hors banque est refusée explicitement.
La génération IA depuis un document sera un endpoint serveur séparé,
quand le module IA sera branché (clés côté serveur uniquement).

## Migrations suivantes (backend)

1. **Notifications serveur** : bienvenue, détection de nouvelles épreuves,
   puis envoi WhatsApp réel (fournisseur WhatsApp Business) branché sur
   l’opt-in déjà recueilli dans Paramètres.
2. **Tentatives de quiz serveur** : historique, XP et streaks déjà calculés
   côté client devront être validés côté serveur (anti-triche léger).
3. **IA serveur** : analyse de document, génération de quiz (jusqu’à 500),
   explications — clés API exclusivement côté serveur.
4. **Compositions et contributions modérées** : enseignants créent des
   composés réels, étudiants déposent des épreuves/corrigés, validation
   admin réelle (file serveur).
5. **Durcir l’existant (suite)** : vérification d’e-mail, fournisseur
   d’e-mail pour la remise automatique des liens de réinitialisation,
   base gérée (D1/PostgreSQL) dès que le trafic dépassera une instance.
