/**
 * Contrats Utilisateurs & Authentification — Campusly
 * ---------------------------------------------------------------------------
 * Comptes et sessions sont gérés par le backend Campusly
 * (`server/auth.ts` : mots de passe scrypt, sessions par cookie httpOnly,
 * base JSON du serveur migrable vers une base gérée). Le frontend ne fait
 * qu'appeler ces opérations : il ne valide jamais une autorisation par
 * lui-même.
 */

import type { DateRange, PageQuery, TeacherStatus, UserRole } from "./common";

/** Facultés et instituts de l'UAC (référentiel partagé). */
export type FacultyCode =
  | "FAST"
  | "FASEG"
  | "FADESP"
  | "EPAC"
  | "FSS"
  | "FSA"
  | "ENEAM"
  | "FLLAC"
  | "FASHS"
  | "INJEPS";

export const FACULTIES: ReadonlyArray<{ code: FacultyCode; label: string }> = [
  { code: "FAST", label: "FAST — Sciences et Techniques" },
  { code: "FASEG", label: "FASEG — Sciences Éco & Gestion" },
  { code: "FADESP", label: "FADESP — Droit & Sciences Politiques" },
  { code: "EPAC", label: "EPAC — École Polytechnique" },
  { code: "FSS", label: "FSS — Sciences de la Santé" },
  { code: "FSA", label: "FSA — Sciences Agronomiques" },
  { code: "ENEAM", label: "ENEAM — Économie Appliquée" },
  { code: "FLLAC", label: "FLLAC — Lettres, Langues, Arts & Communication" },
  { code: "FASHS", label: "FASHS — Sciences Humaines" },
  { code: "INJEPS", label: "INJEPS — Sports & Éducation" },
];

/** Départements proposés par faculté (suggestions de saisie).
 * ---------------------------------------------------------------------------
 * Noms repris du catalogue académique sourcé (`services/data/
 * catalogue.ts`, voir `docs/CATALOGUE_UAC.md`) : la parité exacte entre les
 * deux listes est verrouillée par `tests/catalogue.test.ts`. Pour corriger
 * un nom de département, modifier le catalogue puis cette liste dans le
 * même commit — le test échouera sinon.
 */
export const DEPARTMENTS_BY_FACULTY: Readonly<Record<FacultyCode, readonly string[]>> = {
  FAST: ["Mathématiques", "Physique", "Chimie", "Biologie Végétale", "Zoologie", "Génétique", "Sciences de la Terre", "Biochimie et Biologie Cellulaire"],
  FASEG: ["Sciences Économiques", "Sciences de Gestion"],
  FADESP: ["Droit Public", "Droit Privé", "Sciences Politiques"],
  EPAC: ["Génie Civil", "Génie Électrique", "Génie Informatique et Télécommunications", "Génie Mécanique et Énergétique", "Génie Biomédical", "Génie de l’Environnement"],
  FSS: ["Médecine", "Pharmacie", "Odontostomatologie", "Assistants Sociaux (ESAS)", "Kinésithérapie (ESK)", "Nutrition et Diététique"],
  FSA: ["Sciences et Techniques de Production Végétale", "Sciences et Techniques de Production Animale", "Nutrition et Sciences et Technologies Alimentaires", "Aménagement et Gestion de l’Environnement", "Économie, Socio-Anthropologie et Communication pour le Développement Rural"],
  ENEAM: ["Statistique", "Planification du Développement", "Management des Organisations", "Informatique", "Expertise Comptable UEMOA"],
  FLLAC: ["Lettres Modernes", "Sciences du Langage et de la Communication", "Études Germaniques", "Études Hispaniques", "Anglais", "Arts"],
  FASHS: ["Histoire et Archéologie", "Géographie et Aménagement du Territoire", "Sociologie et Anthropologie", "Sciences de l’Éducation et de la Formation", "Philosophie", "Psychologie"],
  INJEPS: ["Sciences et Techniques des Activités Physiques et Sportives (STAPS)", "Sciences et Techniques des Activités Socio-Éducatives (STASE)"],
};

/** Niveau académique (gamification), calculé côté serveur en production. */
export interface AcademicLevel {
  key: "new" | "beginner" | "apprentice" | "intermediate" | "advanced" | "expert";
  name: string;
  xp: number;
  nextLevelName: string;
  nextThreshold: number;
  progressPercent: number;
}

/** Préférences d'alertes WhatsApp (opt-in explicite de l'étudiant). */
export interface WhatsAppAlertPreferences {
  /** Numéro béninois canonique (+229XXXXXXXX), saisi par l'utilisateur. */
  phone: string;
  /** Nouvelles épreuves publiées dans sa faculté. */
  newExams: boolean;
  /** Rappels de révision (objectif de la semaine, quiz du jour). */
  revisionReminders: boolean;
  /** Compte à rebours J-7 des examens qu'il a déclarés dans son plan. */
  examReminders: boolean;
  /** Date d'enregistrement du choix, conservée dans le profil serveur. */
  activatedAt?: string;
}

/** Profil public d'un utilisateur. */
export interface UserProfile {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  role: UserRole;
  teacherStatus: TeacherStatus;
  matricule?: string;
  faculty: FacultyCode;
  department: string;
  photoUrl?: string;
  title?: string;
  level: AcademicLevel;
  streakDays: number;
  credits: number;
  joinedAt: string;
  /** Matières principales (enseignants). */
  subjects?: string[];
  /** Filière déclarée à l'onboarding (catalogue officiel quand il la rattache). */
  filiere?: string;
  /** Niveau d'études déclaré à l'onboarding (L1…M2). */
  studyLevel?: string;
  /** Alertes WhatsApp choisies par l'étudiant (opt-in). */
  whatsappAlerts?: WhatsAppAlertPreferences;
}

/** Session courante renvoyée par `/api/auth/session`. */
export interface AuthSession {
  user: UserProfile;
  /** Date d'expiration de la session (ISO). */
  expiresAt: string;
}

export interface LoginInput {
  /** Matricule UAC (8 chiffres) ou adresse e-mail. */
  identifier: string;
  password: string;
}

export interface RegisterInput {
  prenom: string;
  nom: string;
  email: string;
  password: string;
  role: Extract<UserRole, "learner" | "teacher">;
  matricule?: string;
  faculty: FacultyCode;
  department?: string;
  subjects?: string[];
}

export interface TeacherActivationInput {
  matricule: string;
  faculty: FacultyCode;
  department: string;
  title: string;
  /** Code d'invitation émis par le secrétariat académique. */
  invitationCode?: string;
}

export interface ProfileUpdateInput {
  prenom?: string;
  nom?: string;
  faculty?: FacultyCode;
  department?: string;
  title?: string;
  photoUrl?: string;
  subjects?: string[];
  filiere?: string;
  studyLevel?: string;
  whatsappAlerts?: WhatsAppAlertPreferences;
  /** Niveau académique recalculé après un quiz (XP + streak locaux). */
  level?: AcademicLevel;
  streakDays?: number;
}

/** Opérations d'authentification (miroir des futurs endpoints). */
export interface AuthServiceContract {
  getSession(): Promise<AuthSession | null>;
  login(input: LoginInput): Promise<AuthSession>;
  register(input: RegisterInput): Promise<AuthSession>;
  logout(): Promise<void>;
  requestTeacherActivation(input: TeacherActivationInput): Promise<{ teacherStatus: TeacherStatus; message: string }>;
  updateProfile(input: ProfileUpdateInput): Promise<UserProfile>;
}

/** Opérations d'administration des utilisateurs (rôle `admin` requis). */
export interface AdminUserQuery extends PageQuery {
  role?: UserRole;
  teacherStatus?: TeacherStatus;
  faculty?: string;
  search?: string;
  joinedAt?: DateRange;
}
