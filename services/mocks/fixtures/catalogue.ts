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
 * renseignées que pour le département d'Anglais de la FLLAC, à partir de la
 * maquette « version finale du 05 janvier 2024 » de la licence et du master
 * d'anglais (document diffusé par des étudiants) : les intitulés des
 * éléments constitutifs y sont lisibles semestre par semestre, mais
 * l'appariement UE ↔ élément est illisible dans la copie scannée — les
 * codes d'UE existent donc sans que nous osions les attribuer. L'emploi du
 * temps officiel 2024-2025 montre que les cohortes déjà en L2/L3 suivent
 * encore l'ancienne maquette (codes ANG136x) : la génération précédente
 * est archivée dans `docs/CATALOGUE_UAC.md`. Validation par le département
 * toujours souhaitable avant publication publique des codes.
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
    // Matières (Anglais uniquement) : maquette « version finale du
    // 05 janvier 2024 » (licence + master), 119 éléments constitutifs
    // répartis par niveau/semestre — L1 : 11 + 9, L2 : 10 + 12,
    // L3 : 14 + 16, M1 : 15 + 18, M2 : 13 + 1. En L3 et en master, les
    // listes mélangent tronc commun et les deux parcours (Linguistique /
    // Littératures et Civilisations) : le catalogue ne distingue pas les
    // parcours, les intitulés seuls sont repris. Les cohortes antérieures
    // à la réforme 2024 suivent l'ancienne maquette (voir docs).
    // Les maquettes des cinq autres départements restent à collecter.
    code: "FLLAC",
    departments: [
      { name: "Lettres Modernes" },
      { name: "Sciences du Langage et de la Communication" },
      { name: "Études Germaniques" },
      { name: "Études Hispaniques" },
      {
        name: "Anglais",
        subjects: [
          // L1 — Semestre 1 (maquette 2024)
          { title: "Thème", level: "L1", semester: "S1" },
          { title: "Compréhension et expression orales", level: "L1", semester: "S1" },
          { title: "Grammaire anglaise", level: "L1", semester: "S1" },
          { title: "Linguistique générale", level: "L1", semester: "S1" },
          { title: "Civilisation africaine", level: "L1", semester: "S1" },
          { title: "Civilisation américaine", level: "L1", semester: "S1" },
          { title: "Civilisation britannique", level: "L1", semester: "S1" },
          { title: "LV2 : Allemand - Arabe - Espagnol (une langue au choix)", level: "L1", semester: "S1" },
          { title: "Technique d’expression française", level: "L1", semester: "S1" },
          { title: "Informatique", level: "L1", semester: "S1" },
          { title: "Recherche documentaire", level: "L1", semester: "S1" },
          // L1 — Semestre 2
          { title: "Version", level: "L1", semester: "S2" },
          { title: "Compréhension et expression écrites", level: "L1", semester: "S2" },
          { title: "Grammaire anglaise", level: "L1", semester: "S2" },
          { title: "Phonétique et Phonologie", level: "L1", semester: "S2" },
          { title: "Littérature africaine", level: "L1", semester: "S2" },
          { title: "Littérature américaine", level: "L1", semester: "S2" },
          { title: "Littérature britannique", level: "L1", semester: "S2" },
          { title: "LV2 : Allemand - Arabe - Espagnol (une langue au choix)", level: "L1", semester: "S2" },
          { title: "Informatique", level: "L1", semester: "S2" },
          // L2 — Semestre 3
          { title: "Thème", level: "L2", semester: "S1" },
          { title: "Compréhension et expression orales", level: "L2", semester: "S1" },
          { title: "Grammaire anglaise", level: "L2", semester: "S1" },
          { title: "Phonétique et phonologie", level: "L2", semester: "S1" },
          { title: "Histoire de la pensée africaine", level: "L2", semester: "S1" },
          { title: "Histoire de la pensée américaine", level: "L2", semester: "S1" },
          { title: "Histoire de la pensée britannique", level: "L2", semester: "S1" },
          { title: "LV2 : Allemand - Arabe - Espagnol (une langue au choix)", level: "L2", semester: "S1" },
          { title: "Technique d’expression française", level: "L2", semester: "S1" },
          { title: "Informatique", level: "L2", semester: "S1" },
          // L2 — Semestre 4
          { title: "Version", level: "L2", semester: "S2" },
          { title: "Compréhension et expression écrites", level: "L2", semester: "S2" },
          { title: "Grammaire anglaise", level: "L2", semester: "S2" },
          { title: "Histoire de la langue", level: "L2", semester: "S2" },
          { title: "Introduction à la sociolinguistique", level: "L2", semester: "S2" },
          { title: "Littérature africaine", level: "L2", semester: "S2" },
          { title: "Littérature américaine", level: "L2", semester: "S2" },
          { title: "Littérature britannique", level: "L2", semester: "S2" },
          { title: "LV2 : Allemand - Arabe - Espagnol (une langue au choix)", level: "L2", semester: "S2" },
          { title: "Grammaire française", level: "L2", semester: "S2" },
          { title: "Informatique", level: "L2", semester: "S2" },
          { title: "Sociologie / Sport et santé (un cours au choix)", level: "L2", semester: "S2" },
          // L3 — Semestre 5 (tronc commun + parcours Linguistique / Littératures et Civilisations)
          { title: "Thème", level: "L3", semester: "S1" },
          { title: "Version", level: "L3", semester: "S1" },
          { title: "Stylistique 1", level: "L3", semester: "S1" },
          { title: "Littérature et civilisation africaines", level: "L3", semester: "S1" },
          { title: "Littérature et civilisation américaines", level: "L3", semester: "S1" },
          { title: "Littérature et civilisation britanniques", level: "L3", semester: "S1" },
          { title: "Littérature comparée", level: "L3", semester: "S1" },
          { title: "Littérature orale", level: "L3", semester: "S1" },
          { title: "Théories grammaticales", level: "L3", semester: "S1" },
          { title: "Morphologie", level: "L3", semester: "S1" },
          { title: "Sémantique et pragmatique", level: "L3", semester: "S1" },
          { title: "Contact des langues", level: "L3", semester: "S1" },
          { title: "Variations linguistiques", level: "L3", semester: "S1" },
          { title: "Didactique des langues", level: "L3", semester: "S1" },
          // L3 — Semestre 6 (tronc commun + parcours)
          { title: "Thème", level: "L3", semester: "S2" },
          { title: "Version", level: "L3", semester: "S2" },
          { title: "Méthodologie de la recherche et de la rédaction académique 1", level: "L3", semester: "S2" },
          { title: "Méthodologie de la recherche et de la rédaction académique 2", level: "L3", semester: "S2" },
          { title: "Introduction au Droit", level: "L3", semester: "S2" },
          { title: "Littérature et civilisation africaines", level: "L3", semester: "S2" },
          { title: "Littérature et civilisation américaines", level: "L3", semester: "S2" },
          { title: "Littérature et civilisation britanniques", level: "L3", semester: "S2" },
          { title: "Littérature comparée", level: "L3", semester: "S2" },
          { title: "Littérature orale", level: "L3", semester: "S2" },
          { title: "Théories grammaticales", level: "L3", semester: "S2" },
          { title: "Syntaxe", level: "L3", semester: "S2" },
          { title: "Sémantique et pragmatique", level: "L3", semester: "S2" },
          { title: "Contact des langues", level: "L3", semester: "S2" },
          { title: "Variations linguistiques", level: "L3", semester: "S2" },
          { title: "Didactique des langues", level: "L3", semester: "S2" },
          // Master 1 — Semestre 1 (tronc commun + parcours)
          { title: "Thème", level: "M1", semester: "S1" },
          { title: "Version", level: "M1", semester: "S1" },
          { title: "Théorie littéraire", level: "M1", semester: "S1" },
          { title: "Esthétique littéraire", level: "M1", semester: "S1" },
          { title: "Civilisation africaine", level: "M1", semester: "S1" },
          { title: "Civilisation américaine", level: "M1", semester: "S1" },
          { title: "Civilisation britannique", level: "M1", semester: "S1" },
          { title: "Approche comparative", level: "M1", semester: "S1" },
          { title: "Théories grammaticales", level: "M1", semester: "S1" },
          { title: "Sémantique et pragmatique", level: "M1", semester: "S1" },
          { title: "Analyse du discours", level: "M1", semester: "S1" },
          { title: "Variations linguistiques", level: "M1", semester: "S1" },
          { title: "Stylistique", level: "M1", semester: "S1" },
          { title: "Méthodologie de recherche en littérature", level: "M1", semester: "S1" },
          { title: "Méthodologie de recherche en linguistique", level: "M1", semester: "S1" },
          // Master 1 — Semestre 2 (tronc commun + parcours)
          { title: "Thème", level: "M1", semester: "S2" },
          { title: "Version", level: "M1", semester: "S2" },
          { title: "Projet de recherche", level: "M1", semester: "S2" },
          { title: "Littérature africaine", level: "M1", semester: "S2" },
          { title: "Littérature américaine", level: "M1", semester: "S2" },
          { title: "Littérature britannique", level: "M1", semester: "S2" },
          { title: "Littérature comparée", level: "M1", semester: "S2" },
          { title: "Littérature orale", level: "M1", semester: "S2" },
          { title: "Théorie littéraire", level: "M1", semester: "S2" },
          { title: "Méthodologie de recherche en littérature", level: "M1", semester: "S2" },
          { title: "Théories grammaticales", level: "M1", semester: "S2" },
          { title: "Lexicologie", level: "M1", semester: "S2" },
          { title: "Sémantique et pragmatique", level: "M1", semester: "S2" },
          { title: "Multilinguisme et aménagement linguistique", level: "M1", semester: "S2" },
          { title: "Didactique des langues", level: "M1", semester: "S2" },
          { title: "Analyse du discours", level: "M1", semester: "S2" },
          { title: "Stylistique", level: "M1", semester: "S2" },
          { title: "Méthodologie de recherche en linguistique", level: "M1", semester: "S2" },
          // Master 2 — Semestre 3 (parcours)
          { title: "Littérature africaine", level: "M2", semester: "S1" },
          { title: "Littérature américaine", level: "M2", semester: "S1" },
          { title: "Littérature britannique", level: "M2", semester: "S1" },
          { title: "Littérature comparée", level: "M2", semester: "S1" },
          { title: "Littérature orale", level: "M2", semester: "S1" },
          { title: "Théorie littéraire", level: "M2", semester: "S1" },
          { title: "Méthodologie de recherche en littérature", level: "M2", semester: "S1" },
          { title: "Approche comparative", level: "M2", semester: "S1" },
          { title: "Approche descriptive", level: "M2", semester: "S1" },
          { title: "Multilinguisme et variations linguistiques", level: "M2", semester: "S1" },
          { title: "Analyse du discours", level: "M2", semester: "S1" },
          { title: "Planification linguistique", level: "M2", semester: "S1" },
          { title: "Méthodologie de recherche en linguistique", level: "M2", semester: "S1" },
          // Master 2 — Semestre 4
          { title: "Mémoire de Master", level: "M2", semester: "S2" },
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
      "https://www.scribd.com/document/785004602/Maquette-Anglais-Version-Finale-Du-05-Janvier-2024",
      "https://www.scribd.com/document/776832094/Emploi-du-temps-provisoire-SEMESTRE-3",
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
