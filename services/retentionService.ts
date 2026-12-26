/**
 * retentionService — boucle de retour de l'étudiant (locale, sans backend)
 * --------------------------------------------------------------------------
 * Ce module regroupe la mécanique de rétention faisable côté navigateur :
 * opt-in WhatsApp (activation par lien wa.me vers le numéro Campusly, aucun
 * envoi automatique — les envois partiront du backend quand il existera),
 * plan personnel d'examens déclarés par l'étudiant avec compte à rebours,
 * objectif de la semaine branché sur son onboarding, quiz du jour sur ses
 * matières et calcul de la série (streak) à partir des tentatives réelles.
 *
 * Aucune date d'examen officielle n'est inventée : seules les dates que
 * l'étudiant déclare lui-même sont affichées. Aucun classement de promotion
 * n'est fabriqué : il exigera les comptes synchronisés du backend.
 */

import type { UserProfile, WhatsAppAlertPreferences } from "@/types";
import { siteConfig } from "@/config/site";
import { DEMO_QUIZ_BANK } from "./mocks/fixtures/quizzes";
import { demoStore, uid } from "./mocks/store";

/* ── Numéro WhatsApp (Bénin) ─────────────────────────────────────────────── */

/** Ramène un numéro saisi à la forme canonique +229XXXXXXXX, sinon null. */
export function normalizeBeninPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 8) digits = `229${digits}`;
  return /^229\d{8}$/.test(digits) ? `+${digits}` : null;
}

export interface WhatsAppOptInInput {
  phone?: string;
  faculty: UserProfile["faculty"];
  filiere?: string;
  department?: string;
  newExams: boolean;
  revisionReminders: boolean;
  examReminders: boolean;
}

/**
 * Lien wa.me vers le numéro Campusly (config/site.ts) avec le message
 * d'activation pré-rempli : l'étudiant envoie lui-même le message, ce qui
 * vaut opt-in explicite sur WhatsApp. Aucun message n'est envoyé à sa place.
 */
export function whatsAppOptInUrl(input: WhatsAppOptInInput): string {
  const to = siteConfig.whatsapp.replace(/\D/g, "");
  const choices = [
    input.newExams ? "les nouvelles épreuves de ma filière" : null,
    input.revisionReminders ? "un rappel de révision chaque semaine" : null,
    input.examReminders ? "un rappel J-7 avant mes examens déclarés" : null,
  ].filter(Boolean);
  const cible = [input.filiere ?? input.department, input.faculty].filter(Boolean).join(" — ");
  const phone = input.phone ? normalizeBeninPhone(input.phone) ?? input.phone.trim() : null;
  const lines = [
    "Bonjour Campusly, je veux activer les alertes WhatsApp pour mes études.",
    cible ? `Ma filière : ${cible}.` : null,
    choices.length ? `Je souhaite recevoir : ${choices.join(", ")}.` : "Je souhaite recevoir : mes rappels d'études.",
    phone ? `Mon numéro pour les alertes : ${phone}.` : null,
  ].filter(Boolean);
  return `https://wa.me/${to}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/* ── Plan personnel d'examens ─────────────────────────────────────────────── */

export interface PlannedExam {
  id: string;
  subject: string;
  /** Date choisie par l'étudiant, au format yyyy-mm-dd. */
  dateISO: string;
}

const PLAN_PREFIX = "study-plan";

function planKey(userId: string): string {
  return `${PLAN_PREFIX}:${userId}`;
}

function sortByDate(exams: PlannedExam[]): PlannedExam[] {
  return [...exams].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
}

export function listPlannedExams(userId: string): PlannedExam[] {
  return sortByDate(demoStore.read<PlannedExam[]>(planKey(userId), []));
}

export function addPlannedExam(userId: string, subjectRaw: string, dateISO: string): PlannedExam {
  const subject = subjectRaw.trim();
  if (!subject || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO) || Number.isNaN(Date.parse(`${dateISO}T12:00:00`))) {
    throw new Error("Indique une matière et une date d'examen valide.");
  }
  const exam: PlannedExam = { id: uid("planned-exam"), subject, dateISO };
  demoStore.write(planKey(userId), sortByDate([...listPlannedExams(userId), exam]));
  return exam;
}

export function removePlannedExam(userId: string, examId: string): void {
  demoStore.write(
    planKey(userId),
    listPlannedExams(userId).filter((exam) => exam.id !== examId),
  );
}

/* ── Dates et compte à rebours ────────────────────────────────────────────── */

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayKey(now: Date = new Date()): string {
  return dateKey(now);
}

function parseKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

/** Jours calendaires jusqu'à la date (0 = aujourd'hui, négatif = passé). */
export function daysUntil(dateISO: string, now: Date = new Date()): number {
  const from = parseKey(todayKey(now)).getTime();
  const to = parseKey(dateISO).getTime();
  return Math.round((to - from) / 86_400_000);
}

export function countdownLabel(days: number): string {
  if (days < 0) return `Il y a ${-days} j`;
  if (days === 0) return "Aujourd'hui";
  if (days === 1) return "Demain";
  return `J-${days}`;
}

export function formatPlannedDateFr(dateISO: string): string {
  return parseKey(dateISO).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* ── Objectif de la semaine ───────────────────────────────────────────────── */

export interface WeeklyFocusItem {
  subject: string;
  dateISO?: string;
  daysUntil?: number;
}

/**
 * « À réviser cette semaine » : les examens déclarés dans les 7 prochains
 * jours priment ; à défaut, les matières de l'onboarding orientent l'effort.
 */
export function weeklyFocus(
  user: Pick<UserProfile, "subjects">,
  planned: PlannedExam[],
  now: Date = new Date(),
): WeeklyFocusItem[] {
  const soon = planned
    .map((exam) => ({ exam, days: daysUntil(exam.dateISO, now) }))
    .filter((item) => item.days >= 0 && item.days <= 7)
    .sort((a, b) => a.days - b.days)
    .map((item) => ({ subject: item.exam.subject, dateISO: item.exam.dateISO, daysUntil: item.days }));
  if (soon.length > 0) return soon;
  return (user.subjects ?? [])
    .map((subject) => subject.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((subject) => ({ subject }));
}

/** Résumé texte copiable pour WhatsApp (l'étudiant se le partage lui-même). */
export function buildRevisionDigest(
  user: Pick<UserProfile, "subjects" | "filiere" | "department" | "faculty">,
  planned: PlannedExam[],
  streakDays: number,
  now: Date = new Date(),
): string {
  const focus = weeklyFocus(user, planned, now);
  const upcoming = planned
    .map((exam) => ({ exam, days: daysUntil(exam.dateISO, now) }))
    .filter((item) => item.days >= 0)
    .slice(0, 3);
  const lines = [
    "Mon plan de révision Campusly",
    [user.filiere ?? user.department, user.faculty].filter(Boolean).join(" · "),
    "",
    upcoming.length
      ? `Prochains examens : ${upcoming.map((item) => `${item.exam.subject} (${countdownLabel(item.days)})`).join(", ")}.`
      : "Aucune date d'examen ajoutée pour le moment.",
    focus.length
      ? `À réviser cette semaine : ${focus.map((item) => item.subject).join(", ")}.`
      : "Objectif de la semaine : relire un cours et faire un quiz.",
    `Série de révision : ${streakDays} jour(s).`,
  ];
  return lines.join("\n");
}

/* ── Quiz du jour et série ────────────────────────────────────────────────── */

export interface DailyChallenge {
  subject: string;
  questionCount: number;
  totalQuestions: number;
  dateKey: string;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function quizBankSubjects(): string[] {
  return Object.keys(DEMO_QUIZ_BANK);
}

/**
 * Matière du jour, déterministe par date civile : elle tourne dans la banque
 * sur les matières déclarées à l'onboarding (ou, pour la FAST, dans toute la
 * banque actuelle). Hors banque : null — l'interface l'explique au lieu
 * d'inventer des questions.
 */
export function dailyChallengeFor(
  user: Pick<UserProfile, "subjects" | "faculty" | "department" | "filiere">,
  now: Date = new Date(),
): DailyChallenge | null {
  const bankSubjects = quizBankSubjects();
  const profileTexts = [...(user.subjects ?? []), user.filiere ?? "", user.department]
    .map((text) => text.trim())
    .filter(Boolean);
  const matched = bankSubjects.filter((bankSubject) =>
    profileTexts.some((text) => {
      const a = normalizeText(text);
      const b = normalizeText(bankSubject);
      return a.includes(b) || b.includes(a);
    }),
  );
  const candidates = matched.length > 0 ? matched : user.faculty === "FAST" ? bankSubjects : [];
  if (candidates.length === 0) return null;
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  const subject = candidates[((dayNumber % candidates.length) + candidates.length) % candidates.length];
  const totalQuestions = DEMO_QUIZ_BANK[subject]?.length ?? 0;
  if (totalQuestions === 0) return null;
  return {
    subject,
    questionCount: Math.min(5, totalQuestions),
    totalQuestions,
    dateKey: todayKey(now),
  };
}

/**
 * Série (streak) : jours calendaires consécutifs comptant au moins une
 * tentative réelle, en comptant depuis aujourd'hui (ou hier, si rien
 * aujourd'hui — la journée n'est pas encore terminée).
 */
export function computeStreakDays(attemptIsoDates: string[], now: Date = new Date()): number {
  const days = new Set<string>();
  for (const iso of attemptIsoDates) {
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime())) days.add(dateKey(date));
  }
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function hasActivityToday(attemptIsoDates: string[], now: Date = new Date()): boolean {
  const today = todayKey(now);
  return attemptIsoDates.some((iso) => {
    const date = new Date(iso);
    return !Number.isNaN(date.getTime()) && dateKey(date) === today;
  });
}

export type { WhatsAppAlertPreferences };
