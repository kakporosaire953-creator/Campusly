# Catalogue académique de l'UAC — structure trouvée et limites

> Recherche effectuée le 26 décembre 2026. Données appliquées dans
> `services/mocks/fixtures/catalogue.ts` (source de vérité) et
> `DEPARTMENTS_BY_FACULTY` (`types/auth.ts`, parité verrouillée par
> `tests/catalogue.test.ts`).
>
> Arborescence LMD retenue : **Faculté → Département → Filière → Niveau
> (L1…M2) → Semestre (S1/S2) → Matière** (composante d'une UE).

## Ce qui a été trouvé, faculté par faculté

| Faculté | Départements (vérifiés) | Filières connues | Matières |
|---|---|---|---|
| FAST | 8 : Mathématiques, Physique, Chimie, Biologie Végétale, Zoologie, Génétique, Sciences de la Terre, Biochimie et Biologie Cellulaire | 8 licences (uac.bj) : Mathématiques, Physique, Chimie, Sciences Naturelles, Géologie, Biochimie, Biotechnologie alimentaire, Physiologie | — (à collecter) |
| FASEG | 2 mentions depuis 2025-2026 : Sciences Économiques, Sciences de Gestion | 13 licences rattachées à leur mention (site officiel) | — (à collecter) |
| FADESP | 3 : Droit Public, Droit Privé, Sciences Politiques | (mêmes intitulés) | — (à collecter ; doc L1 repéré écarté : FDSE Parakou, voir ci-dessous) |
| EPAC | 6 : Génie Civil, Génie Électrique, Génie Informatique et Télécommunications, Génie Mécanique et Énergétique, Génie Biomédical, Génie de l'Environnement | Mécanisation Agricole (rattachement à confirmer) | — (à collecter) |
| FSS | 6 mentions : Médecine, Pharmacie, Odontostomatologie, ESAS, ESK, Nutrition et Diététique | (les mentions sont les filières) | — (à collecter ; cursus Bac+6/+7, niveaux à part) |
| FSA | 5 : Production Végétale, Production Animale, Nutrition et Sciences et Technologies Alimentaires, Aménagement et Gestion de l'Environnement, Économie/Socio-Anthropologie/Communication pour le Développement Rural | — | — (à collecter) |
| ENEAM | 5 : Statistique, Planification du Développement, Management des Organisations, Informatique, Expertise Comptable UEMOA | 10 filières (liste historique du ministère, à revalider) | — (à collecter) |
| **FLLAC** | **6 : Lettres Modernes, Sciences du Langage et de la Communication, Études Germaniques, Études Hispaniques, Anglais, Arts** | Lettres Modernes, Sciences du Langage et de la Communication, Anglais, Allemand, Espagnol (guides MESRS) | **Anglais : maquette 2024 complète L1→M2, 119 matières ; LM : 1 cours vérifié (syllabus)** (voir ci-dessous) |
| FASHS | 6 : Histoire et Archéologie, Géographie et Aménagement du Territoire, Sociologie et Anthropologie, Sciences de l'Éducation et de la Formation, Philosophie, Psychologie | (mêmes intitulés) | — (à collecter) |
| INJEPS | 2 : STAPS, STASE (noms complets dans le catalogue) | (les deux filières) | — (à collecter) |

## Corrections apportées à l'ancien référentiel du code

- **FLLAC** : 3 départements déclarés → **6 départements** réels.
- **FAST** : « Informatique » retiré (à l'UAC, l'informatique relève de
  l'IFRI, institut séparé — hors périmètre des 10 facultés actuelles).
- **FASEG** : les 5 suggestions ad hoc sont remplacées par les 2 mentions
  officielles entrées en vigueur à la rentrée 2025-2026.
- **INJEPS** : « Sciences de l'Éducation et de la Formation » (qui relève
  de la FASHS) remplacée par la vraie seconde filière, la STASE.
- **FSA / FASHS / FSS / EPAC / ENEAM** : noms alignés sur les sites
  officiels des entités.

## Matières documentées : FLLAC — Anglais (maquette 2024)

Document récupéré : « Maquette des cours de Licence et Master — Anglais,
version finale du 05 janvier 2024 » (diffusée par des étudiants, Scribd
785004602). Les intitulés des éléments constitutifs (EC) y sont lisibles
semestre par semestre ; en revanche l'appariement EC ↔ UE est illisible
dans la copie scannée (colonnes mélangées), donc **aucun code d'UE n'est
attribué** dans le catalogue tant qu'un PDF propre n'a pas été obtenu.

119 matières saisies, par niveau/semestre :

| Niveau | Semestre impair | Semestre pair |
|---|---|---|
| L1 | 11 (Thème, Compréhension et expression orales, Grammaire anglaise, Linguistique générale, Civilisations africaine/américaine/britannique, LV2, Technique d'expression française, Informatique, Recherche documentaire) | 9 (Version, Compréhension et expression écrites, Phonétique et Phonologie, Littératures africaine/américaine/britannique…) |
| L2 | 10 (Histoire de la pensée africaine/américaine/britannique…) | 12 (Histoire de la langue, Introduction à la sociolinguistique, Grammaire française, Sociologie / Sport et santé au choix…) |
| L3 | 14 (tronc commun + parcours Linguistique / Littératures et Civilisations) | 16 (Méthodologie de la recherche… 1 et 2, Introduction au Droit, Syntaxe…) |
| M1 | 15 | 18 (Lexicologie, Multilinguisme et aménagement linguistique, Projet de recherche…) |
| M2 | 13 | 1 (Mémoire de Master) |

En L3 et en master, les listes mélangent le tronc commun et les deux
parcours : le catalogue reprend les intitulés sans distinguer les parcours.

### Transition entre maquettes (cohortes)

L'emploi du temps officiel du département d'Anglais pour 2024-2025
(Scribd 776832094, en-tête « UAC / FLLAC / Département d'Anglais »)
montre le Semestre 3 en codes `ANG1361`…`ANG1367` : les cohortes déjà en
L2/L3 en 2024-2025 suivent encore l'**ancienne maquette**, dont les listes
avaient été saisies dans une première version de ce catalogue :

- L1 S1 ancienne : 16 matières sous 7 UE `ANG1161`…`ANG1167` (Phonétique,
  Expression écrite/orale, Grammaire, Thème, Version, Introduction à la
  linguistique anglaise, Genres littéraires, Civilisations, Méthodologie
  de recherche, Informatique pratique, TEEO, Mise en scène) — codes
  corroborés par un PV de résultats S1 2023-2024.
- L2 ancienne (listes étudiantes) : S3 (romans africains/anglais/américains,
  syntaxe et sémantique, anglais du tourisme et de l'hôtellerie…) et S4
  (phonologie, histoire économique RU/Afrique/Amérique, TEFL…).

Le catalogue retient la maquette 2024 (offre actuelle pour les nouveaux
entrants) ; ces anciennes listes restent utiles pour les épreuves des
cohortes en cours de fin de parcours.

### Maquette de 2019 (historique)

La maquette de 2019 (Scribd 622460250, époque « Pôle LSHE ») décrivait
trois options dès le S3 : Littérature et Civilisations / Linguistique-
Grammaire, et **Tourisme et Métiers Culturels**. Elle est remplacée par
l'offre 2024 (parcours Linguistique / Littératures et Civilisations en
L3 et master) ; le maintien d'une option Tourisme dans l'offre actuelle
reste à confirmer auprès du département.

## Plateforme officielle de cours — cours.uac.bj (inventaire FLLAC)

La plateforme officielle de cours de l'UAC (cours.uac.bj) publie, pour
chaque licence de recherche FLLAC, des dossiers de cours par semestre :

| Licence de recherche (FLLAC) | Sem. 1-2 | Sem. 3-4 | Sem. 5-6 |
|---|---|---|---|
| Allemand (Études Germaniques) | 21 documents | 17 | 17 |
| Anglais | 23 | 16 | 22 |
| Espagnol (Études Hispaniques) | 12 | 10 | 10 |
| Lettres Modernes | 17 | 16 | 7 |
| Linguistique (Sciences du Langage et de la Communication) | 11 | 13 | 18 |

Ces nombres sont des **documents de cours** (un par matière/UE, plus
éventuellement des syllabus), pas des nombres de matières : ils servent
d'inventaire-cible pour la collecte. La plateforme renvoie HTTP 500 à nos
outils d'exploration automatique : récupération à faire via un navigateur
humain ou un relais étudiant FLLAC (téléchargement des dossiers).

Seul un cours a pu être vérifié à ce jour hors Anglais, depuis son syllabus
officiel indexé (docplayer.fr) : **« Théâtre et pratiques théâtrales au
Bénin depuis 1990 »**, Lettres Modernes, Licence Semestre 6, UE `THS1601`
(4 crédits). Il est intégré au catalogue comme premier jalon LM.

### Document écarté : la « maquette L1 Droit » repérée sur Scribd

Le document « MAQUETTE L1 DROIT — NOUVELLE OFFRE 2024-2025 » (Scribd
826433508) porte l'en-tête « Faculté FDSE, Domaine Sciences Juridiques,
Mention Droit, Spécialité Droit Public/Privé ». FDSE désigne la Faculté de
Droit et des Sciences Économiques de l'**Université de Parakou**, pas la
FADESP de l'UAC : le document n'a donc **pas** été intégré. La maquette
L1 de la FADESP reste à récupérer (même démarche que pour l'Anglais).

## Limites connues (rien n'est inventé)

1. **Matières des 9 autres facultés et des 5 autres départements FLLAC** :
   les maquettes officielles (UE par semestre) ne sont pas publiées en accès
   libre de façon exploitable. Le catalogue les laisse vides — l'interface
   doit afficher un état vide honnête plutôt que des matières fictives. Pour l'Anglais, les codes d'UE de la maquette 2024 et la bascule complète des cohortes restent à confirmer sur un PDF propre de la maquette. La plateforme officielle cours.uac.bj est inaccessible depuis nos outils automatiques (HTTP 500) : ses dossiers de cours FLLAC n'ont pas pu être moissonnés et restent à récupérer via un navigateur humain ou un relais sur place.
2. **EPAC** : la page « programmes » du site officiel est chargée en
   JavaScript ; la liste des 13 filières n'a pas pu être lue en entier.
   La décomposition en 6 départements vient de la présentation publique de
   l'école — à confirmer auprès de l'EPAC.
3. **FAST** : les 8 départements viennent d'une description universitaire
   de la faculté (2017) ; à revalider sur le site de la FAST.
4. **ENEAM** : la liste de filières vient de l'ancienne offre publiée par
   le ministère de l'Éducation ; les diplômes ont évolué (BTS, licence
   professionnelle, master) — à revalider auprès de l'école.
5. **FLLAC — Arts** : le département existe (uac.bj) mais le nom exact de
   sa filière de licence n'a pas été vérifié dans les guides consultés.

## Prochaines collectes conseillées (par ordre de priorité)

1. **Dossiers FLLAC sur cours.uac.bj + validation Anglais** : récupérer
   via un navigateur humain ou un relais étudiant les dossiers de cours
   des licences de recherche FLLAC (inventaire ci-dessus : Allemand,
   Espagnol, Lettres Modernes, Linguistique restent presque entiers ;
   Anglais déjà couvert par la maquette 2024). Faire valider la maquette
   Anglais 2024 par le département et obtenir son PDF propre (codes d'UE).
   Déjà récupérés sur ce chantier : maquette Anglais 2024 (785004602),
   emploi du temps 2024-2025 (776832094), maquette 2019 historique
   (622460250), syllabus LM THS1601 (docplayer), listes ancienne génération
   (856036842, 884477659).
2. **FADESP** : récupérer la vraie maquette L1 de l'UAC (le document
   Scribd repéré est celui de la FDSE de Parakou — écarté, voir
   ci-dessus). Même méthode : cours.uac.bj ou relais étudiant FADESP.
3. **Chaque faculté ensuite** : même méthode — maquette officielle ou
   emploi du temps publié, puis validation par un relais sur place
   (secrétariat de département ou association d'étudiants).
4. **EPAC / FAST / ENEAM** : confirmer les listes de départements et
   filières auprès des écoles.

## Bibliothèque d'épreuves — archive PAESE-UAC (publiée)

La Bibliothèque de l'UAC tient l'archive officielle des sujets d'examen :
**PAESE-UAC** (bu-uac.org/epreuves). Relevé complet le 26/12/2026 (filtre
`?entite=CODE`, pagination `?page=N`, 25 épreuves/page). Le compteur annoncé
par le site est de 1016 épreuves ; les entités identifiées par sondage
totalisent 910 (écart non résolu côté PAESE — sans impact ici : toutes les
facultés du référentiel Campusly ont été sondées).

| Entité PAESE | Épreuves | Publiées sur Campusly |
| --- | --- | --- |
| FAST | 114 | ✅ 114 |
| FASEG | 108 | ✅ 108 |
| FASHS | 110 | ✅ 110 |
| ENEAM | 115 | ✅ 115 |
| INJEPS | 169 | ✅ 169 |
| FSA | 1 | ❌ fichier de test (« epreuve_test_fsa ») |
| EPAC, FSS, FADESP | 0 | — (rien à publier) |
| FLLAC (et ancien code FLASH) | 0 | — toujours rien à publier |
| HERCI | 130 | ❌ hors référentiel Campusly (10 facultés) |
| CIFRED | 39 | ❌ hors référentiel |
| CEFORP | 24 | ❌ hors référentiel |
| Autres | 100 | ❌ entité non attribuée (aucune faculté identifiable) |

Les **616 épreuves** publiées vivent dans `PUBLISHED_EXAMS`
(`services/mocks/fixtures/exams.ts`, générées depuis le relevé — ne pas
éditer à la main). **Copies locales** : les PDF sont rapatriés dans
`public/documents/paese/<id>.pdf` par `scripts/collect-paese.py` (il
télécharge depuis bu-uac.org puis bascule `sourceUrl` vers les copies
locales, uniquement si la collecte est complète) ; en CI, le workflow
« Collecte PAESE — copies locales » exécute la même collecte (le sandbox
de développement ne peut pas joindre bu-uac.org). Tant que les copies ne
sont pas collectées, `sourceUrl` pointe directement sur l'archive
(`https://bu-uac.org/epreuves/<id>/link`, vérifié : le fichier s'ouvre
bien). Dans les deux cas, la provenance PAESE-UAC est conservée
(`contributorName`). Les compteurs par faculté de l'accueil sont dérivés
de `PUBLISHED_EXAM_COUNTS` (même source).

Métadonnées PAESE vs schéma Campusly — choix honnêtes, rien de deviné :

- **Semestre** : PAESE ne le publie pas → `semester: null`, affiché
  « Non précisé » ; le filtre S1/S2 ne retient donc que les épreuves dont
  le semestre est connu (contributions futures).
- **Pages** : non publié → champ absent, jamais estimé.
- **Type** : « Examen » pour tous — classement propre de l'archive
  (« Épreuves d'examens » de PAESE).
- **Matière** : PAESE n'a pas de champ matière ; le nom du fichier déposé
  (nettoyé des horodatages collés type `20200604_12134373`, des suffixes
  `_0018` et des `_` superflus) sert de titre et de matière. Département,
  niveau, année universitaire et date de dépôt sont repris tels quels.
- **Accès libre** : archive publique → `isPremium: false`, 0 crédit.
- Le compteur « épreuves » de l'accueil (`PLATFORM_STATS.exams`) reflète
  le catalogue publié (616), synchronisé par test.

Prochaines étapes : solliciter un dépôt FLLAC dans PAESE (via la BU / le
décanat) ou un relais étudiant pour collecter les annales récentes ;
intégrer HERCI/CIFRED/CEFORP si le référentiel Campusly s'élargit ;
recontrôler périodiquement `bu-uac.org/epreuves?entite=FLLAC`.

## Sources principales

- UAC — page « Entités » (départements FADESP, FASHS, FLLAC, FSS ;
  licences FAST) : https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/
- FASEG — site officiel : https://faseg-uac.bj/
- FSA — site officiel et dépliant 2024-2025 : https://fsa-uac.bj/
- EPAC — site officiel : https://epac-uac.bj/programmes
- MESRS — Guide d'orientation universitaire 2024-2025 (PDF) :
  https://enseignementsuperieur.gouv.bj/uploads/universite_directory/85b712cd25f07f6b8487f34bbd4a8659.pdf
- FLLAC — Maquette Anglais licence + master, version finale du 05/01/2024 (copie diffusée par des étudiants) :
  https://www.scribd.com/document/785004602/Maquette-Anglais-Version-Finale-Du-05-Janvier-2024
- FLLAC — Emploi du temps Anglais 2024-2025, Semestre 3 (en-tête officiel du département) :
  https://www.scribd.com/document/776832094/Emploi-du-temps-provisoire-SEMESTRE-3
- UAC — Plateforme officielle de cours (dossiers par licence de recherche FLLAC) :
  https://cours.uac.bj/u/UyhNIEfzhMAqmXUEf_zP/
- UAC — Liste des formations de licence professionnelles exécutées en 2022-2023 (Service des Statistiques) :
  https://www.uac.bj/wp-content/uploads/2024/09/Cycle_licence_formation.pdf
- FLLAC/LM — Syllabus « Théâtre et pratiques théâtrales au Bénin depuis 1990 » (UE THS1601, indexé via docplayer) :
  https://docplayer.fr/215343152-Universite-d-abomey-calavi-uac-faculte-des-lettres-langues-arts-et-communication-fllac-departement-des-lettres-modernes.html
- Annuaire statistique UAC 2023-2024 (effectifs par faculté/filière) :
  https://recherche-universitaire.uac.bj/wp-content/uploads/2026/01/Annuaire_Statistiques_UAC_2023_2024_VP_31_12_2025.pdf
