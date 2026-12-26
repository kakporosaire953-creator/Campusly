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
| FADESP | 3 : Droit Public, Droit Privé, Sciences Politiques | (mêmes intitulés) | — (à collecter) |
| EPAC | 6 : Génie Civil, Génie Électrique, Génie Informatique et Télécommunications, Génie Mécanique et Énergétique, Génie Biomédical, Génie de l'Environnement | Mécanisation Agricole (rattachement à confirmer) | — (à collecter) |
| FSS | 6 mentions : Médecine, Pharmacie, Odontostomatologie, ESAS, ESK, Nutrition et Diététique | (les mentions sont les filières) | — (à collecter ; cursus Bac+6/+7, niveaux à part) |
| FSA | 5 : Production Végétale, Production Animale, Nutrition et Sciences et Technologies Alimentaires, Aménagement et Gestion de l'Environnement, Économie/Socio-Anthropologie/Communication pour le Développement Rural | — | — (à collecter) |
| ENEAM | 5 : Statistique, Planification du Développement, Management des Organisations, Informatique, Expertise Comptable UEMOA | 10 filières (liste historique du ministère, à revalider) | — (à collecter) |
| **FLLAC** | **6 : Lettres Modernes, Sciences du Langage et de la Communication, Études Germaniques, Études Hispaniques, Anglais, Arts** | Lettres Modernes, Sciences du Langage et de la Communication, Anglais, Allemand, Espagnol (guides MESRS) | **Anglais L1 S1 + L2 S3/S4** (voir ci-dessous) |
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

## Matières documentées : FLLAC — Anglais

- **L1 Semestre 1** : 16 matières sous 7 unités d'enseignement codées
  `ANG1161` → `ANG1167` (Phonétique, Expression écrite/orale, Grammaire,
  Thème, Version, Introduction à la linguistique anglaise, Genres
  littéraires, Civilisations britannique/américaine/africaine,
  Méthodologie de recherche, Informatique pratique, TEEO, Mise en scène…).
  Source : document de maquette diffusé par des étudiants ; les codes sont
  corroborés par un procès-verbal de résultats S1 2023-2024 du département.
- **L2 Semestres 3 et 4** : 29 matières (romans africains/anglais/américains,
  syntaxe et sémantique, anglais du tourisme, histoire économique
  RU/Afrique/Amérique, phonologie, figures de style, TEFL…). Source :
  liste diffusée par des étudiants dont les codes d'UE sont incohérents —
  matières saisies **sans code**, en attente de validation par le département.

## Limites connues (rien n'est inventé)

1. **Matières des 9 autres facultés et des 5 autres départements FLLAC** :
   les maquettes officielles (UE par semestre) ne sont pas publiées en accès
   libre de façon exploitable. Le catalogue les laisse vides — l'interface
   doit afficher un état vide honnête plutôt que des matières fictives.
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

1. **Maquettes officielles FLLAC** : demander aux départements (ou aux
   associations étudiantes) les listes d'UE par niveau/semestre pour
   Lettres Modernes, Sciences du Langage et de la Communication, Études
   Germaniques, Études Hispaniques, Arts, et Anglais L1 S2 / L3.
   Documents étudiants repérés à récupérer et comparer : « Maquette des
   cours de licence Anglais » (Scribd 622460250, 2019), « Maquette Anglais
   — version finale du 05 janvier 2024 » (Scribd 785004602), emploi du
   temps Anglais S3 2024-2025 (Scribd 776832094).
2. **FADESP** : une maquette L1 Droit 2024-2025 est déjà repérée
   (Scribd 826433508) — bon premier terrain hors FLLAC.
3. **Chaque faculté ensuite** : même méthode — maquette officielle ou
   emploi du temps publié, puis validation par un relais sur place
   (secrétariat de département ou association d'étudiants).
4. **EPAC / FAST / ENEAM** : confirmer les listes de départements et
   filières auprès des écoles.

## Sources principales

- UAC — page « Entités » (départements FADESP, FASHS, FLLAC, FSS ;
  licences FAST) : https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/
- FASEG — site officiel : https://faseg-uac.bj/
- FSA — site officiel et dépliant 2024-2025 : https://fsa-uac.bj/
- EPAC — site officiel : https://epac-uac.bj/programmes
- MESRS — Guide d'orientation universitaire 2024-2025 (PDF) :
  https://enseignementsuperieur.gouv.bj/uploads/universite_directory/85b712cd25f07f6b8487f34bbd4a8659.pdf
- Annuaire statistique UAC 2023-2024 (effectifs par faculté/filière) :
  https://recherche-universitaire.uac.bj/wp-content/uploads/2026/01/Annuaire_Statistiques_UAC_2023_2024_VP_31_12_2025.pdf
