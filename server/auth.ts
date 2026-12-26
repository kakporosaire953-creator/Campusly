/**
 * Backend Campusly — authentification (première brique réelle)
 * --------------------------------------------------------------------------
 * Comptes et sessions sont conservés CÔTÉ SERVEUR : un compte créé depuis un
 * téléphone reste valable sur un ordinateur, après vidage du cache, etc.
 *
 * - Mots de passe : jamais en clair — scrypt (node:crypto) + sel aléatoire.
 * - Sessions : jeton aléatoire opaque (32 octets), seul son SHA-256 est
 *   stocké ; le jeton part dans un cookie httpOnly (voir server/http.ts).
 * - Base : fichier JSON du serveur (CAMPUSLY_DATA_DIR, défaut ./data),
 *   écritures atomiques (temporaire + renommage). C'est le socle local ;
 *   la migration vers une base gérée (D1/PostgreSQL) ne changera que cette
 *   couche de persistance, pas les routes ni le frontend.
 *
 * Ce module est réservé au serveur : ne jamais l'importer depuis un
 * composant client (il lit le système de fichiers).
 */

import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FACULTIES } from "@/types/auth";
import type {
  AcademicLevel,
  FacultyCode,
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  TeacherActivationInput,
  UserProfile,
  WhatsAppAlertPreferences,
} from "@/types/auth";
import type { ApiErrorCode, TeacherStatus } from "@/types/common";

export class AuthError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: ApiErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

/* ── Persistance (socle local, migrable) ──────────────────────────────────── */

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface StoredSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

interface Database {
  users: StoredUser[];
  sessions: StoredSession[];
}

const SESSION_DAYS = 30;

export function databasePath(): string {
  const dir = process.env.CAMPUSLY_DATA_DIR || path.join(process.cwd(), "data");
  return path.join(dir, "campusly-db.json");
}

function readDatabase(): Database {
  const file = databasePath();
  if (!existsSync(file)) return { users: [], sessions: [] };
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<Database>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    // Base illisible : on repart d'une base vide plutôt que de planter
    // toutes les connexions (le fichier corrompu reste sur le disque).
    return { users: [], sessions: [] };
  }
}

function writeDatabase(db: Database): void {
  const file = databasePath();
  const dir = path.dirname(file);
  mkdirSync(dir, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(db, null, 2)}\n`, "utf8");
  renameSync(tmp, file);
}

function withDatabase<T>(mutator: (db: Database) => T): T {
  const db = readDatabase();
  const result = mutator(db);
  writeDatabase(db);
  return result;
}

/* ── Hachage mots de passe et jetons ──────────────────────────────────────── */

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, expectedHex] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/* ── Niveau académique (même barème que le frontend) ──────────────────────── */

function computeLevel(xpRaw: number): AcademicLevel {
  const xp = Math.max(0, Math.floor(xpRaw));
  const levels = [
    { key: "new", name: "Nouveau", minXp: 0, maxXp: 100 },
    { key: "beginner", name: "Débutant", minXp: 100, maxXp: 250 },
    { key: "apprentice", name: "Apprenti", minXp: 250, maxXp: 500 },
    { key: "intermediate", name: "Intermédiaire", minXp: 500, maxXp: 1000 },
    { key: "advanced", name: "Avancé", minXp: 1000, maxXp: 2000 },
    { key: "expert", name: "Expert", minXp: 2000, maxXp: 99999 },
  ] as const;
  let index = 0;
  for (let i = 0; i < levels.length; i += 1) {
    if (xp >= levels[i].minXp) index = i;
  }
  const current = levels[index];
  const next = levels[Math.min(index + 1, levels.length - 1)];
  const range = next.minXp - current.minXp || 100;
  const progress = Math.min(100, Math.round(((xp - current.minXp) / range) * 100));
  return {
    key: current.key,
    name: current.name,
    xp,
    nextLevelName: next.name,
    nextThreshold: next.minXp,
    progressPercent: progress,
  };
}

/* ── Helpers profils ──────────────────────────────────────────────────────── */

function toProfile(user: StoredUser): UserProfile {
  const { passwordHash: _passwordHash, ...profile } = user;
  return profile;
}

function isFacultyCode(value: unknown): value is FacultyCode {
  return typeof value === "string" && FACULTIES.some((faculty) => faculty.code === value);
}

function findUser(db: Database, userId: string): StoredUser | undefined {
  return db.users.find((user) => user.id === userId);
}

function pruneExpiredSessions(db: Database): void {
  const now = Date.now();
  db.sessions = db.sessions.filter((session) => Date.parse(session.expiresAt) > now);
}

interface IssuedSession {
  user: UserProfile;
  token: string;
  expiresAt: string;
}

function issueSession(db: Database, user: StoredUser): IssuedSession {
  pruneExpiredSessions(db);
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
  db.sessions.push({
    id: randomBytes(12).toString("hex"),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt,
    createdAt: new Date().toISOString(),
  });
  return { user: toProfile(user), token, expiresAt };
}

/* ── Opérations ───────────────────────────────────────────────────────────── */

export function registerUser(input: RegisterInput): IssuedSession {
  const fields: Record<string, string> = {};
  if (!input.prenom?.trim()) fields.prenom = "Le prénom est obligatoire";
  if (!input.nom?.trim()) fields.nom = "Le nom est obligatoire";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email ?? "")) fields.email = "Adresse e-mail invalide";
  if (!input.password || input.password.length < 8) fields.password = "8 caractères minimum";
  if (input.role !== "learner" && input.role !== "teacher") fields.role = "Rôle invalide";
  if (!isFacultyCode(input.faculty)) fields.faculty = "Faculté invalide";
  if (input.role === "learner" && !/^\d{8}$/.test(input.matricule ?? "")) {
    fields.matricule = "Le matricule UAC comporte 8 chiffres";
  }
  if (Object.keys(fields).length > 0) {
    throw new AuthError(400, "VALIDATION", "Le formulaire contient des erreurs.", fields);
  }

  return withDatabase((db) => {
    const email = input.email.trim().toLowerCase();
    const conflicts: Record<string, string> = {};
    if (db.users.some((user) => user.email.toLowerCase() === email)) {
      conflicts.email = "Cet e-mail est déjà utilisé";
    }
    if (
      input.role === "learner" &&
      input.matricule &&
      db.users.some((user) => user.matricule === input.matricule)
    ) {
      conflicts.matricule = "Ce matricule est déjà associé à un compte";
    }
    if (Object.keys(conflicts).length > 0) {
      throw new AuthError(409, "CONFLICT", "Un compte existe déjà avec ces informations.", conflicts);
    }

    const user: StoredUser = {
      id: `user-${randomBytes(9).toString("hex")}`,
      prenom: input.prenom.trim(),
      nom: input.nom.trim(),
      email: input.email.trim(),
      role: input.role,
      teacherStatus: input.role === "teacher" ? "pending" : "none",
      matricule: input.role === "learner" ? input.matricule : undefined,
      faculty: input.faculty,
      department: input.department?.trim() ?? "",
      title: undefined,
      subjects: input.role === "teacher" ? input.subjects ?? [] : undefined,
      photoUrl: undefined,
      level: computeLevel(0),
      streakDays: 0,
      credits: 0,
      joinedAt: new Date().toISOString(),
      passwordHash: hashPassword(input.password),
    };
    db.users.push(user);
    return issueSession(db, user);
  });
}

export function loginUser(input: LoginInput): IssuedSession {
  const identifier = (input.identifier ?? "").trim();
  if (!identifier || !input.password) {
    throw new AuthError(400, "VALIDATION", "Identifiant et mot de passe requis.");
  }
  return withDatabase((db) => {
    const user = db.users.find(
      (candidate) =>
        candidate.email.toLowerCase() === identifier.toLowerCase() || candidate.matricule === identifier,
    );
    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw new AuthError(401, "UNAUTHENTICATED", "Identifiants incorrects. Vérifie ton e-mail/matricule et ton mot de passe.");
    }
    return issueSession(db, user);
  });
}

export interface SessionIdentity {
  user: UserProfile;
  expiresAt: string;
}

export function getSessionUser(token: string | null): SessionIdentity | null {
  if (!token) return null;
  const db = readDatabase();
  const session = db.sessions.find((candidate) => candidate.tokenHash === hashToken(token));
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return null;
  const user = findUser(db, session.userId);
  if (!user) return null;
  return { user: toProfile(user), expiresAt: session.expiresAt };
}

export function destroySession(token: string | null): void {
  if (!token) return;
  const tokenHash = hashToken(token);
  withDatabase((db) => {
    db.sessions = db.sessions.filter((session) => session.tokenHash !== tokenHash);
  });
}

function requireStoredUser(db: Database, userId: string): StoredUser {
  const user = findUser(db, userId);
  if (!user) throw new AuthError(401, "UNAUTHENTICATED", "Aucune session active.");
  return user;
}

/** Champs modifiables par l'utilisateur — liste blanche, jamais role/credits. */
function sanitizeProfileUpdate(input: ProfileUpdateInput): Partial<StoredUser> {
  const patch: Partial<StoredUser> = {};
  if (typeof input.prenom === "string" && input.prenom.trim()) patch.prenom = input.prenom.trim();
  if (typeof input.nom === "string" && input.nom.trim()) patch.nom = input.nom.trim();
  if (input.faculty !== undefined) {
    if (!isFacultyCode(input.faculty)) {
      throw new AuthError(400, "VALIDATION", "Faculté invalide.", { faculty: "Faculté invalide" });
    }
    patch.faculty = input.faculty;
  }
  if (typeof input.department === "string") patch.department = input.department;
  if (typeof input.title === "string") patch.title = input.title;
  if (typeof input.photoUrl === "string") patch.photoUrl = input.photoUrl;
  if (Array.isArray(input.subjects)) {
    patch.subjects = input.subjects.filter((subject) => typeof subject === "string").map((s) => s.trim()).filter(Boolean);
  }
  if (typeof input.filiere === "string") patch.filiere = input.filiere;
  if (typeof input.studyLevel === "string") patch.studyLevel = input.studyLevel;
  if (input.whatsappAlerts !== undefined) {
    const wa = input.whatsappAlerts as Partial<WhatsAppAlertPreferences> | null;
    if (wa === null) {
      patch.whatsappAlerts = undefined;
    } else if (typeof wa?.phone === "string" && /^\+229\d{8}$/.test(wa.phone)) {
      patch.whatsappAlerts = {
        phone: wa.phone,
        newExams: wa.newExams === true,
        revisionReminders: wa.revisionReminders === true,
        examReminders: wa.examReminders === true,
        activatedAt: typeof wa.activatedAt === "string" ? wa.activatedAt : new Date().toISOString(),
      };
    } else {
      throw new AuthError(400, "VALIDATION", "Numéro WhatsApp invalide.", {
        phone: "Format attendu : +229 suivi de 8 chiffres",
      });
    }
  }
  // XP/streak : le serveur recalcule le niveau depuis l'XP, jamais le client.
  if (typeof input.level?.xp === "number" && Number.isFinite(input.level.xp)) {
    patch.level = computeLevel(input.level.xp);
  }
  if (typeof input.streakDays === "number" && Number.isFinite(input.streakDays)) {
    patch.streakDays = Math.min(3650, Math.max(0, Math.floor(input.streakDays)));
  }
  return patch;
}

export function updateProfileUser(userId: string, input: ProfileUpdateInput): UserProfile {
  const patch = sanitizeProfileUpdate(input);
  return withDatabase((db) => {
    const user = requireStoredUser(db, userId);
    Object.assign(user, patch);
    return toProfile(user);
  });
}

export function requestTeacherActivationUser(
  userId: string,
  input: TeacherActivationInput,
): { teacherStatus: TeacherStatus; message: string } {
  const fields: Record<string, string> = {};
  if (!/^\d{8}$/.test(input.matricule ?? "")) fields.matricule = "Matricule UAC invalide";
  if (!isFacultyCode(input.faculty)) fields.faculty = "Faculté invalide";
  if (!input.department?.trim()) fields.department = "Département obligatoire";
  if (!input.title?.trim()) fields.title = "Grade obligatoire";
  if (Object.keys(fields).length > 0) {
    throw new AuthError(400, "VALIDATION", "La demande est incomplète.", fields);
  }

  withDatabase((db) => {
    const user = requireStoredUser(db, userId);
    if (db.users.some((other) => other.id !== userId && other.matricule === input.matricule)) {
      throw new AuthError(409, "CONFLICT", "Ce matricule est déjà associé à un autre compte.", {
        matricule: "Ce matricule est déjà utilisé",
      });
    }
    user.role = "teacher";
    user.teacherStatus = "pending";
    user.matricule = input.matricule;
    user.faculty = input.faculty;
    user.department = input.department.trim();
    user.title = input.title.trim();
  });

  return {
    teacherStatus: "pending",
    message: "Demande enregistrée. Le secrétariat académique valide le statut enseignant.",
  };
}

export function changePasswordUser(
  userId: string,
  currentPassword: string,
  newPassword: string,
  currentToken?: string | null,
): void {
  if (!newPassword || newPassword.length < 8) {
    throw new AuthError(400, "VALIDATION", "Le nouveau mot de passe est invalide.", {
      newPassword: "8 caractères minimum",
    });
  }
  withDatabase((db) => {
    const user = requireStoredUser(db, userId);
    if (!verifyPassword(currentPassword ?? "", user.passwordHash)) {
      throw new AuthError(400, "VALIDATION", "Le mot de passe actuel est incorrect.", {
        currentPassword: "Mot de passe actuel incorrect",
      });
    }
    user.passwordHash = hashPassword(newPassword);
    // Les autres sessions de ce compte sont invalidées ; la session
    // courante (celle qui fait la demande) reste active.
    const keepHash = currentToken ? hashToken(currentToken) : null;
    db.sessions = db.sessions.filter(
      (session) => session.userId !== userId || session.tokenHash === keepHash,
    );
  });
}

export function deleteUser(userId: string): void {
  withDatabase((db) => {
    requireStoredUser(db, userId);
    db.users = db.users.filter((user) => user.id !== userId);
    db.sessions = db.sessions.filter((session) => session.userId !== userId);
  });
}

export function getUserCounts(): { users: number; learners: number; teachers: number; pendingTeacherRequests: number } {
  const { users } = readDatabase();
  return {
    users: users.length,
    learners: users.filter((user) => user.role === "learner").length,
    teachers: users.filter((user) => user.role === "teacher").length,
    pendingTeacherRequests: users.filter((user) => user.teacherStatus === "pending").length,
  };
}
