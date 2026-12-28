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
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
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

/** Tentatives comptées par clé (connexion/register/reset) — anti-force-brute. */
interface AttemptRecord {
  count: number;
  windowStart: number;
  blockedUntil: number;
}

/** Jeton de réinitialisation : seul le SHA-256 est stocké, usage unique. */
interface PasswordResetRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

interface Database {
  users: StoredUser[];
  sessions: StoredSession[];
  /** Compteurs d'authentification par clé `action:ip:identifiant`. */
  attempts: Record<string, AttemptRecord>;
  passwordResets: PasswordResetRecord[];
}

function emptyDatabase(): Database {
  return { users: [], sessions: [], attempts: {}, passwordResets: [] };
}

const SESSION_DAYS = 30;

export function databasePath(): string {
  const dir = process.env.CAMPUSLY_DATA_DIR || path.join(process.cwd(), "data");
  return path.join(dir, "campusly-db.json");
}

function readDatabase(): Database {
  const file = databasePath();
  if (!existsSync(file)) return emptyDatabase();
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<Database>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      attempts:
        parsed.attempts && typeof parsed.attempts === "object" && !Array.isArray(parsed.attempts)
          ? parsed.attempts
          : {},
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
    };
  } catch (error) {
    // Base illisible : JAMAIS repartir à vide en silence (perte des comptes).
    // On conserve une copie horodatée du fichier fautif pour réparation,
    // on journalise, et l'API répond 500 jusqu'à correction manuelle.
    const backup = `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, "-")}`;
    try {
      copyFileSync(file, backup);
    } catch {
      /* copie impossible : l'erreur ci-dessous reste la réponse */
    }
    console.error(`[campusly] Base de comptes illisible : ${file} (copie : ${backup})`, error);
    throw new AuthError(500, "INTERNAL", "La base de comptes du serveur est illisible. Contacte le support Campusly.");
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
  try {
    const result = mutator(db);
    writeDatabase(db);
    return result;
  } catch (error) {
    // Persister quand même : les compteurs anti-force-brute vivent dans le
    // même mutateur qui lève l'erreur (401/429) après les avoir mis à jour.
    try {
      writeDatabase(db);
    } catch {
      /* l'erreur métier d'origine reste celle renvoyée */
    }
    throw error;
  }
}

/* ── Hachage mots de passe et jetons ──────────────────────────────────────── */

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keylen: 64 } as const;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, SCRYPT_PARAMS.keylen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
  }).toString("hex");
  // Format versionné : les paramètres sont relus à la vérification, ce qui
  // permettra de renforcer le coût plus tard sans invalider les comptes.
  return `scrypt$v1$${SCRYPT_PARAMS.N}$${SCRYPT_PARAMS.r}$${SCRYPT_PARAMS.p}$${salt}$${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  try {
    const parts = stored.split("$");
    let N: number = SCRYPT_PARAMS.N;
    let r: number = SCRYPT_PARAMS.r;
    let p: number = SCRYPT_PARAMS.p;
    let salt: string | undefined;
    let expectedHex: string | undefined;
    if (parts[1] === "v1" && parts.length === 7) {
      N = Number(parts[2]);
      r = Number(parts[3]);
      p = Number(parts[4]);
      salt = parts[5];
      expectedHex = parts[6];
      const sane =
        Number.isInteger(N) && N >= 1024 && N <= 2 ** 20 && (N & (N - 1)) === 0 &&
        Number.isInteger(r) && r >= 1 && r <= 64 &&
        Number.isInteger(p) && p >= 1 && p <= 16;
      if (!sane) return false;
    } else if (parts.length === 3) {
      // Ancien format `scrypt$salt$hash` (coût par défaut Node) : les
      // comptes créés avant le versionnement restent valides.
      salt = parts[1];
      expectedHex = parts[2];
    }
    if (parts[0] !== "scrypt" || !salt || !expectedHex) return false;
    const expected = Buffer.from(expectedHex, "hex");
    if (expected.length === 0) return false;
    const actual = scryptSync(password, salt, expected.length, { N, r, p });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** Haché factice vérifié quand le compte n'existe pas : sans lui, la durée
 *  de réponse révélerait si l'identifiant existe (énumération par timing). */
let dummyPasswordHash: string | null = null;
function getDummyPasswordHash(): string {
  if (!dummyPasswordHash) dummyPasswordHash = hashPassword(randomBytes(18).toString("hex"));
  return dummyPasswordHash;
}

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

function assertPasswordPolicy(password: string, field: string): void {
  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    throw new AuthError(400, "VALIDATION", "Le mot de passe est invalide.", {
      [field]: `${PASSWORD_MIN_LENGTH} caractères minimum`,
    });
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    throw new AuthError(400, "VALIDATION", "Le mot de passe est invalide.", {
      [field]: `${PASSWORD_MAX_LENGTH} caractères maximum`,
    });
  }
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

/* ── Protection anti-force-brute (compteurs persistés dans la base) ───────── */

/** Contexte de requête fourni par la couche HTTP (adresse IP réelle). */
export interface AuthRequestMeta {
  ip?: string;
}

const LOGIN_WINDOW_MS = 15 * 60_000;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_BLOCK_MS = 15 * 60_000;
const REGISTER_WINDOW_MS = 60 * 60_000;
const REGISTER_MAX_ATTEMPTS = 10;
const RESET_WINDOW_MS = 60 * 60_000;
const RESET_MAX_ATTEMPTS = 5;
const PASSWORD_RESET_TTL_MS = 60 * 60_000;

function ipKey(meta?: AuthRequestMeta): string {
  return meta?.ip?.trim() || "unknown";
}

function assertNotBlocked(db: Database, key: string): void {
  const record = db.attempts[key];
  if (record && record.blockedUntil > Date.now()) {
    throw new AuthError(429, "RATE_LIMITED", "Trop de tentatives. Réessaie dans quelques minutes.");
  }
}

/** Incrémente le compteur de la clé (fenêtre glissante) et le persiste. */
function touchAttempt(db: Database, key: string, windowMs: number): AttemptRecord {
  const now = Date.now();
  let record = db.attempts[key];
  if (!record || now - record.windowStart > windowMs) {
    record = { count: 0, windowStart: now, blockedUntil: 0 };
  }
  record.count += 1;
  db.attempts[key] = record;
  return record;
}

function pruneExpiredResets(db: Database): void {
  const now = Date.now();
  db.passwordResets = db.passwordResets.filter((reset) => Date.parse(reset.expiresAt) > now);
}

/* ── Opérations ───────────────────────────────────────────────────────────── */

export function registerUser(input: RegisterInput, meta?: AuthRequestMeta): IssuedSession {
  const fields: Record<string, string> = {};
  if (!input.prenom?.trim()) fields.prenom = "Le prénom est obligatoire";
  if (!input.nom?.trim()) fields.nom = "Le nom est obligatoire";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((input.email ?? "").trim())) fields.email = "Adresse e-mail invalide";
  if (!input.password || input.password.length < PASSWORD_MIN_LENGTH) {
    fields.password = `${PASSWORD_MIN_LENGTH} caractères minimum`;
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    fields.password = `${PASSWORD_MAX_LENGTH} caractères maximum`;
  }
  if (input.role !== "learner" && input.role !== "teacher") fields.role = "Rôle invalide";
  if (!isFacultyCode(input.faculty)) fields.faculty = "Faculté invalide";
  if (input.role === "learner" && !/^\d{8}$/.test(input.matricule ?? "")) {
    fields.matricule = "Le matricule UAC comporte 8 chiffres";
  }
  if (Object.keys(fields).length > 0) {
    throw new AuthError(400, "VALIDATION", "Le formulaire contient des erreurs.", fields);
  }

  return withDatabase((db) => {
    // Anti-spam d'inscriptions : au-delà du quota horaire par IP, 429.
    const attemptKey = `register:${ipKey(meta)}`;
    assertNotBlocked(db, attemptKey);
    if (touchAttempt(db, attemptKey, REGISTER_WINDOW_MS).count > REGISTER_MAX_ATTEMPTS) {
      throw new AuthError(429, "RATE_LIMITED", "Trop de tentatives. Réessaie plus tard.");
    }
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
      email,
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

export function loginUser(input: LoginInput, meta?: AuthRequestMeta): IssuedSession {
  const identifier = (input.identifier ?? "").trim();
  if (!identifier || !input.password) {
    throw new AuthError(400, "VALIDATION", "Identifiant et mot de passe requis.");
  }
  return withDatabase((db) => {
    const attemptKey = `login:${ipKey(meta)}:${identifier.toLowerCase()}`;
    assertNotBlocked(db, attemptKey);
    const user = db.users.find(
      (candidate) =>
        candidate.email.toLowerCase() === identifier.toLowerCase() || candidate.matricule === identifier,
    );
    // Toujours vérifier un haché (factice si le compte n'existe pas) pour ne
    // pas révéler l'existence du compte par le temps de réponse.
    const passwordOk = verifyPassword(input.password, user?.passwordHash ?? getDummyPasswordHash());
    if (!user || !passwordOk) {
      const record = touchAttempt(db, attemptKey, LOGIN_WINDOW_MS);
      if (record.count >= LOGIN_MAX_FAILURES) {
        record.blockedUntil = Date.now() + LOGIN_BLOCK_MS;
      }
      throw new AuthError(401, "UNAUTHENTICATED", "Identifiants incorrects. Vérifie ton e-mail/matricule et ton mot de passe.");
    }
    delete db.attempts[attemptKey];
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
  assertPasswordPolicy(newPassword ?? "", "newPassword");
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
    db.passwordResets = db.passwordResets.filter((reset) => reset.userId !== userId);
  });
}

export interface PasswordResetRequestResult {
  sent: true;
  /**
   * Jeton en clair — réservé au serveur (journalisation pour remise au
   * titulaire par le secrétariat) et aux tests. La route HTTP ne le
   * renvoie JAMAIS au client : la réponse est générique, qu'un compte
   * existe ou non (pas d'énumération).
   */
  token: string | null;
}

export function requestPasswordReset(
  identifierRaw: string,
  meta?: AuthRequestMeta,
): PasswordResetRequestResult {
  const identifier = (identifierRaw ?? "").trim();
  if (!identifier) return { sent: true, token: null };
  return withDatabase((db) => {
    pruneExpiredResets(db);
    const attemptKey = `reset:${ipKey(meta)}:${identifier.toLowerCase()}`;
    assertNotBlocked(db, attemptKey);
    if (touchAttempt(db, attemptKey, RESET_WINDOW_MS).count > RESET_MAX_ATTEMPTS) {
      return { sent: true, token: null };
    }
    const user = db.users.find(
      (candidate) =>
        candidate.email.toLowerCase() === identifier.toLowerCase() || candidate.matricule === identifier,
    );
    if (!user) return { sent: true, token: null };

    const token = randomBytes(32).toString("base64url");
    // Un seul jeton actif par compte : le nouveau remplace l'ancien.
    db.passwordResets = db.passwordResets.filter((reset) => reset.userId !== user.id);
    db.passwordResets.push({
      id: `reset-${randomBytes(9).toString("hex")}`,
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS).toISOString(),
      createdAt: new Date().toISOString(),
    });
    // Aucun fournisseur d'e-mail n'est encore branché : le lien est
    // journalisé côté serveur pour être transmis au titulaire du compte
    // par le secrétariat (e-mail/WhatsApp). Le jour où un fournisseur
    // sera configuré, l'envoi partira d'ici — jamais côté client.
    console.info(
      `[campusly] Réinitialisation demandée pour le compte ${user.id} : /auth?resetToken=${token} (valide 1 h)`,
    );
    return { sent: true, token };
  });
}

export function confirmPasswordReset(tokenRaw: string, newPassword: string): { ok: true } {
  assertPasswordPolicy(newPassword ?? "", "newPassword");
  const token = (tokenRaw ?? "").trim();
  return withDatabase((db) => {
    pruneExpiredResets(db);
    const tokenHash = hashToken(token);
    const reset = db.passwordResets.find((candidate) => candidate.tokenHash === tokenHash);
    if (!reset) {
      throw new AuthError(400, "VALIDATION", "Lien de réinitialisation invalide ou expiré. Redemande un lien.", {
        token: "Jeton invalide ou expiré (1 h) : redemande un lien.",
      });
    }
    const user = requireStoredUser(db, reset.userId);
    user.passwordHash = hashPassword(newPassword);
    // Usage unique + toutes les sessions du compte invalidées : celui qui
    // réinitialise repart d'une connexion fraîche avec le nouveau secret.
    db.passwordResets = db.passwordResets.filter((candidate) => candidate.userId !== user.id);
    db.sessions = db.sessions.filter((session) => session.userId !== user.id);
    return { ok: true as const };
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
