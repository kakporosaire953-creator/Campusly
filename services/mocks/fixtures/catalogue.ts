/**
 * Catalogue académique de l'UAC — structure officielle par faculté.
 * ---------------------------------------------------------------------------
 * Arborescence retenue (système LMD) :
 *   Faculté → Département → Filière → Niveau (L1…M2) → Semestre (S1/S2)
 *   → Matière (composante d'une unité d'enseignement).
 *
 * PROVENANCE (recherche du 26/12/2026, sources citées par faculté ci-dessous) :
 * les départements sont ceux publiés par l'Université d'Abomey-Calavi
 * (page « Entités » de uac.bj) et les sites officiels des facultés. Les
 * filières viennent des sites des facultés et des guides officiels
 * d'orientation du MESRS (enseignement superieur.gouv.bj).
 *
 * HONNÊTETÉ DES DONNÉES : rien n'est inventé. Là où une liste n'a pas pu être
 * vérifiée sur une source officielle, le champ est laissé vide et la limite
 * est écrite dans le commentaire de la faculté. Les matières ne sont
 * renseignées que pour le département d'Anglais de la FLLAC (L1 S1, L2 S3/S4),
 * à partir de documents de maquette diffusés par des étudiants — les codes
 * d'UE du S1 sont corroborés par un procès-verbal de résultats 2023-2024 ;
 * les listes S3/S4 proviennent d'un document étudiant dont les codes sont
 * incohérents : elles sont donc saisies sans code, en attente de validation
 * par le département. Voir `docs/CATALOGUE_UAC.md` pour le détail et les
 * prochaines collectes (maquettes officielles PDF par département).
 *
 * `DEPARTMENTS_BY_FACULTY` (types/auth.ts) reprend exactement les noms de
 * départements ci-dessous : un test (`tests/catalogue.test.ts`) verrouille
 * cette parité pour que les deux sources ne divergent jamais.
 */

import type { FacultyCode } from "@/types/auth";
import type { LicenceLevel, Semester } from "@/types/exam";

/** Une matière (cours) d'une unité d'enseignement. */
export interface CatalogueSubject {
  /** Intitulé de la matière, tel que publié dans la maquette. */
  title: string;
  /** Code de l'unité d'enseignement porteuse (ex. « ANG1161 »), si vérifié. */
  ueCode?: string;
  level: LicenceLevel;
  semester: Semester;
}

/** Un département d'une faculté, ses filières et (quand on les connaît) ses matières. */
export interface CatalogueDepartment {
  name: string;
  /** Filières de licence rattachées à ce département, quand la source les relie explicitement. */
  filieres?: readonly string[];
  /** Matières connues — vide tant que la maquette officielle n'a pas été collectée. */
  subjects?: readonly CatalogueSubject[];
}

export interface FacultyCatalogue {
  code: FacultyCode;
  departments: readonly CatalogueDepartment[];
  /** Filières publiées au niveau de la faculté, non rattachées à un département par la source. */
  filieres?: readonly string[];
  /** Sources consultées pour cette faculté (URLs). */
  sources: readonly string[];
}

export const ACADEMIC_CATALOGUE: readonly FacultyCatalogue[] = [
  {
    // Source : page « Entités » de l'UAC (formations de licence FAST) et
    // description des 8 départements dans une thèse sur l'UAC (2017).
    // « Informatique » a été retiré : à l'UAC, l'informatique relève de
    // l'IFRI (institut séparé), pas d'un département de la FAST.
    code: "FAST",
    departments: [
      { name: "Mathématiques" },
      { name: "Physique" },
      { name: "Chimie" },
      { name: "Biologie Végétale" },
      { name: "Zoologie" },
      { name: "Génétique" },
      { name: "Sciences de la Terre" },
      { name: "Biochimie et Biologie Cellulaire" },
    ],
    filieres: [
      "Mathématiques",
      "Physique",
      "Chimie",
      "Sciences Naturelles",
      "Géologie",
      "Biochimie",
      "Biotechnologie alimentaire",
      "Physiologie",
    ],
    sources: [
      "https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/",
      "http://www.mcours.net/cours/pdf/hascl4/bgghassclic1621.pdf",
    ],
  },
  {
    // Source : site officiel faseg-uac.bj (formations de licence et de
    // master). Depuis la rentrée 2025-2026, les départements sont organisés
    // en deux « mentions » : Sciences Économiques et Sciences de Gestion.
    code: "FASEG",
    departments: [
      {
        name: "Sciences Économiques",
        filieres: [
          "Économétrie et Statistique Appliquées",
          "Économie de la Microfinance",
          "Économie et Finance des Collectivités Locales",
          "Économie Appliquée et Politiques de Développement",
          "Économie et Gestion des Exploitations Agricoles",
          "Économie et Gestion des Structures Sanitaires",
          "Analyse et Planification des Projets",
        ],
      },
      {
        name: "Sciences de Gestion",
        filieres: [
          "Sciences et Techniques Comptables et Financières",
          "Comptabilité Audit et Contrôle de Gestion",
          "Finance Banque et Assurance",
          "Entrepreneuriat et Gestion des PME",
          "Gestion des Ressources Humaines",
          "Marketing et Stratégie",
        ],
      },
    ],
    sources: ["https://faseg-uac.bj/"],
  },
  {
    // Source : page « Entités » de l'UAC — « trois (03) Départements ».
    code: "FADESP",
    departments: [
      { name: "Droit Public" },
      { name: "Droit Privé" },
      { name: "Sciences Politiques" },
    ],
    sources: ["https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/"],
  },
  {
    // Sources : site officiel epac-uac.bj (filières GC, GE, GIT, GME, GBM
    // visibles dans l'index du site ; la page programmes est chargée en
    // JavaScript et n'a pas pu être lue en entier) et présentation de
    // l'EPAC (six départements, dont le Génie de l'Environnement).
    // La filière « Mécanisation Agricole » (licence professionnelle) est
    // publiée par l'ancien site de l'école : rattachement à confirmer.
    code: "EPAC",
    departments: [
      { name: "Génie Civil" },
      { name: "Génie Électrique" },
      { name: "Génie Informatique et Télécommunications" },
      { name: "Génie Mécanique et Énergétique" },
      { name: "Génie Biomédical" },
      { name: "Génie de l’Environnement" },
    ],
    filieres: ["Mécanisation Agricole"],
    sources: [
      "https://epac-uac.bj/programmes",
      "https://coe-epac.com/en/index.php/cycle-ingenieur-de-lepac/",
    ],
  },
  {
    // Source : page « Entités » de l'UAC — départements (mentions) de la FSS.
    // Cursus longs (médecine Bac+7, pharmacie Bac+6) : les niveaux L1…M2 du
    // LMD classique ne s'appliquent pas tels quels à la santé ; les matières
    // seront saisies quand les maquettes par année seront collectées.
    code: "FSS",
    departments: [
      { name: "Médecine" },
      { name: "Pharmacie" },
      { name: "Odontostomatologie" },
      { name: "Assistants Sociaux (ESAS)" },
      { name: "Kinésithérapie (ESK)" },
      { name: "Nutrition et Diététique" },
    ],
    sources: ["https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/"],
  },
  {
    // Source : site officiel fsa-uac.bj (accueil et dépliant 2024-2025) —
    // cinq départements.
    code: "FSA",
    departments: [
      { name: "Sciences et Techniques de Production Végétale" },
      { name: "Sciences et Techniques de Production Animale" },
      { name: "Nutrition et Sciences et Technologies Alimentaires" },
      { name: "Aménagement et Gestion de l’Environnement" },
      { name: "Économie, Socio-Anthropologie et Communication pour le Développement Rural" },
    ],
    sources: [
      "https://fsa-uac.bj/",
      "https://fsa-uac.bj/wp-content/uploads/2025/03/depliant_FSA_2024_2025.pdf",
    ],
  },
  {
    // Sources : encyclopédie (cinq départements de l'ENEAM) et ancienne
    // offre de formation publiée par le ministère (education.benin.bj) pour
    // les filières — cette dernière liste est historique et devra être
    // revalidée auprès de l'école (les cycles BTS / Licence professionnelle
    // / Master existent toujours).
    code: "ENEAM",
    departments: [
      { name: "Statistique" },
      { name: "Planification du Développement" },
      { name: "Management des Organisations" },
      { name: "Informatique" },
      { name: "Expertise Comptable UEMOA" },
    ],
    filieres: [
      "Gestion des Entreprises",
      "Gestion des Banques",
      "Gestion Commerciale",
      "Gestion des Transports et Logistique",
      "Statistique",
      "Planification",
      "Informatique de Gestion",
      "Comptabilité Gestion",
      "Banque et Finance d’Entreprise",
      "Marketing et Action Commerciale",
    ],
    sources: [
      "https://fr.wikipedia.org/wiki/%C3%89cole_nationale_d'%C3%A9conomie_appliqu%C3%A9e_et_de_management_de_Cotonou",
      "http://www.education.benin.bj/index.php/orientation/enseignement-superieur/universite-dabomey-calavi/offre-formation-abomey-calavi",
    ],
  },
  {
    // Faculté d'ouverture (voir OPENING_FACULTIES dans config/site.ts).
    // Départements : page « Entités » de l'UAC (six départements).
    // Filières : guides officiels d'orientation du MESRS 2024-2025 et
    // 2025-2026 (Lettres Modernes, Sciences du Langage et de la
    // Communication, Anglais, Allemand, Espagnol).
    // Matières : seul le département d'Anglais est documenté à ce jour —
    // L1 S1 (codes ANG1161…ANG1167, corroborés par un PV de résultats
    // 2023-2024) et L2 S3/S4 (listes diffusées par des étudiants, codes
    // incohérents dans le document : saisies sans code). Tout le reste des
    // maquettes FLLAC reste à collecter auprès des départements.
    code: "FLLAC",
    departments: [
      { name: "Lettres Modernes" },
      { name: "Sciences du Langage et de la Communication" },
      { name: "Études Germaniques" },
      { name: "Études Hispaniques" },
      {
        name: "Anglais",
        subjects: [
          // L1 — Semestre 1 (UE ANG1161)
          { title: "Phonétique", ueCode: "ANG1161", level: "L1", semester: "S1" },
          { title: "Expression Écrite", ueCode: "ANG1161", level: "L1", semester: "S1" },
          { title: "Expression Orale", ueCode: "ANG1161", level: "L1", semester: "S1" },
          { title: "Grammaire", ueCode: "ANG1161", level: "L1", semester: "S1" },
          // L1 — Semestre 1 (UE ANG1162)
          { title: "Thème", ueCode: "ANG1162", level: "L1", semester: "S1" },
          { title: "Version", ueCode: "ANG1162", level: "L1", semester: "S1" },
          // L1 — Semestre 1 (UE ANG1163)
          { title: "Introduction à la Linguistique Anglaise", ueCode: "ANG1163", level: "L1", semester: "S1" },
          { title: "Genres Littéraires et Introduction à la Littérature", ueCode: "ANG1163", level: "L1", semester: "S1" },
          // L1 — Semestre 1 (UE ANG1164)
          { title: "Civilisation Britannique : Traditions & Cultures", ueCode: "ANG1164", level: "L1", semester: "S1" },
          { title: "Civilisation Américaine : Traditions & Cultures", ueCode: "ANG1164", level: "L1", semester: "S1" },
          { title: "Civilisation Africaine : Traditions & Cultures", ueCode: "ANG1164", level: "L1", semester: "S1" },
          // L1 — Semestre 1 (UE ANG1165)
          { title: "Introduction à la Méthodologie de Recherche", ueCode: "ANG1165", level: "L1", semester: "S1" },
          { title: "Compte Rendu de Lecture", ueCode: "ANG1165", level: "L1", semester: "S1" },
          // L1 — Semestre 1 (UE ANG1166)
          { title: "Informatique Pratique", ueCode: "ANG1166", level: "L1", semester: "S1" },
          { title: "Technique de l’Expression Écrite et Orale (TEEO)", ueCode: "ANG1166", level: "L1", semester: "S1" },
          // L1 — Semestre 1 (UE ANG1167)
          { title: "Initiation à la Mise en Scène", ueCode: "ANG1167", level: "L1", semester: "S1" },
          // L2 — Semestre 3 (codes non fiables dans le document source : omis)
          { title: "Phonétique", level: "L2", semester: "S1" },
          { title: "Grammaire", level: "L2", semester: "S1" },
          { title: "Expression écrite", level: "L2", semester: "S1" },
          { title: "Étude de romans africains", level: "L2", semester: "S1" },
          { title: "Étude de romans anglais", level: "L2", semester: "S1" },
          { title: "Étude de romans américains", level: "L2", semester: "S1" },
          { title: "Syntaxe et Sémantique", level: "L2", semester: "S1" },
          { title: "Anglais du tourisme et de l’hôtellerie", level: "L2", semester: "S1" },
          { title: "Thème", level: "L2", semester: "S1" },
          { title: "Version", level: "L2", semester: "S1" },
          { title: "Technique de la rédaction académique", level: "L2", semester: "S1" },
          { title: "Variables, échantillonnage et technique de collecte de données", level: "L2", semester: "S1" },
          { title: "Technique de l’Expression Écrite et Orale (TEEO)", level: "L2", semester: "S1" },
          { title: "Allemand/Espagnol", level: "L2", semester: "S1" },
          { title: "Initiation à la gestion de projet", level: "L2", semester: "S1" },
          // L2 — Semestre 4 (codes non fiables dans le document source : omis)
          { title: "Phonologie", level: "L2", semester: "S2" },
          { title: "Figures de style", level: "L2", semester: "S2" },
          { title: "Histoire économique du Royaume-Uni", level: "L2", semester: "S2" },
          { title: "Histoire économique de l’Afrique", level: "L2", semester: "S2" },
          { title: "Histoire économique de l’Amérique", level: "L2", semester: "S2" },
          { title: "Anglais de l’informatique", level: "L2", semester: "S2" },
          { title: "Analyse linguistique", level: "L2", semester: "S2" },
          { title: "Teaching English as a Foreign Language", level: "L2", semester: "S2" },
          { title: "Grammaire contextuelle et fonctionnelle", level: "L2", semester: "S2" },
          { title: "Technique de rédaction académique", level: "L2", semester: "S2" },
          { title: "Projet de recherche et planification", level: "L2", semester: "S2" },
          { title: "Plagiat, éthique et politique en sciences sociales", level: "L2", semester: "S2" },
          { title: "Styles de référence", level: "L2", semester: "S2" },
          { title: "Initiation à la rédaction d’un projet", level: "L2", semester: "S2" },
        ],
      },
      { name: "Arts" },
    ],
    filieres: [
      "Lettres Modernes",
      "Sciences du Langage et de la Communication",
      "Anglais",
      "Allemand",
      "Espagnol",
    ],
    sources: [
      "https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/",
      "https://enseignementsuperieur.gouv.bj/uploads/universite_directory/85b712cd25f07f6b8487f34bbd4a8659.pdf",
      "https://www.scribd.com/document/856036842/Les-Matieres-Du-Semestre-1-d-Anglais-Fllac-uac",
      "https://www.scribd.com/document/884477659/Liste-Des-UEs-de-2e-Annee",
    ],
  },
  {
    // Source : page « Entités » de l'UAC (domaines de formation de la FASHS,
    // créée en 2017 par scission de l'ex-FLASH).
    code: "FASHS",
    departments: [
      { name: "Histoire et Archéologie" },
      { name: "Géographie et Aménagement du Territoire" },
      { name: "Sociologie et Anthropologie" },
      { name: "Sciences de l’Éducation et de la Formation" },
      { name: "Philosophie" },
      { name: "Psychologie" },
    ],
    sources: ["https://www.uac.bj/ufr-entites-facultes-instituts-centres-uac/"],
  },
  {
    // Sources : fiches de l'INJEPS (Porto-Novo) — deux filières :
    // STAPS et STASE. L'ancienne suggestion « Sciences de l'Éducation et
    // de la Formation » relevait de la FASHS, pas de l'INJEPS.
    code: "INJEPS",
    departments: [
      { name: "Sciences et Techniques des Activités Physiques et Sportives (STAPS)" },
      { name: "Sciences et Techniques des Activités Socio-Éducatives (STASE)" },
    ],
    sources: [
      "https://legrandfrere.africa/etablissement/institut-national-de-la-jeunesse-de-leducation-physique-et-du-sport-injeps/",
      "https://www.oreilleducampus.org/universite-porto-novo/164-institut-national-de-la-jeunesse-de-l-education-physique-et-du-sport-injeps-upn-benin-etudes-formation-en-filiere-offres-formations-etude-diplome-licence-professionnelle-master-recherche-professionnel-debouche.html",
    ],
  },
];

/** Catalogue d'une faculté par son code. */
export function facultyCatalogue(code: FacultyCode): FacultyCatalogue | undefined {
  return ACADEMIC_CATALOGUE.find((entry) => entry.code === code);
}

/** Catalogue d'un département d'une faculté, par son nom exact. */
export function departmentCatalogue(
  code: FacultyCode,
  departmentName: string,
): CatalogueDepartment | undefined {
  return facultyCatalogue(code)?.departments.find((dept) => dept.name === departmentName);
}

/**
 * Toutes les matières connues d'une faculté — ou d'un seul département
 * quand `departmentName` est fourni. Vide tant que les maquettes du
 * périmètre demandé n'ont pas été collectées : l'interface doit alors
 * afficher un état vide honnête, jamais de matière inventée.
 */
export function catalogueSubjects(code: FacultyCode, departmentName?: string): CatalogueSubject[] {
  const faculty = facultyCatalogue(code);
  if (!faculty) return [];
  const departments = departmentName
    ? faculty.departments.filter((dept) => dept.name === departmentName)
    : faculty.departments;
  return departments.flatMap((dept) => [...(dept.subjects ?? [])]);
}
