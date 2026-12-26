import { describe, expect, it, vi } from "vitest";
import {
  addPlannedExam,
  computeStreakDays,
  countdownLabel,
  dailyChallengeFor,
  daysUntil,
  hasActivityToday,
  listPlannedExams,
  normalizeBeninPhone,
  removePlannedExam,
  weeklyFocus,
  whatsAppOptInUrl,
} from "@/services/retentionService";
import { notificationService } from "@/services/notificationService";
import { authService } from "@/services/authService";
import { quizService } from "@/services/quizService";
import { localStore } from "@/services/localStore";
import { PUBLISHED_EXAMS } from "@/services/data/exams";
import { buildExamShareText } from "@/features/exams/WhatsAppShare";

vi.mock("@/services/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api/client")>();
  const { createMockApiClient } = await import("./backendMock");
  return { ...actual, apiClient: createMockApiClient(actual.ApiError) };
});

/**
 * Boucle de rétention : opt-in WhatsApp, plan personnel et compte à rebours,
 * quiz du jour sur les matières de l'onboarding, série réelle, détection de
 * nouvelles épreuves. Aucune date officielle ni aucun classement fabriqué.
 */

const NOW = new Date(2026, 11, 26, 12, 0, 0); // 26 déc. 2026, midi local

function isoDaysAgo(days: number): string {
  return new Date(2026, 11, 26 - days, 9, 0, 0).toISOString();
}

describe("alertes WhatsApp (opt-in)", () => {
  it("normalise les numéros béninois saisis sous toutes leurs formes", () => {
    expect(normalizeBeninPhone("97 00 00 00")).toBe("+22997000000");
    expect(normalizeBeninPhone("+229 97-00-00-00")).toBe("+22997000000");
    expect(normalizeBeninPhone("0022997000000")).toBe("+22997000000");
    expect(normalizeBeninPhone("22997000000")).toBe("+22997000000");
  });

  it("refuse les numéros invalides ou étrangers au format attendu", () => {
    expect(normalizeBeninPhone("12345")).toBeNull();
    expect(normalizeBeninPhone("+33612345678")).toBeNull();
    expect(normalizeBeninPhone("")).toBeNull();
  });

  it("prépare le lien d'activation wa.me avec le message d'accord explicite", () => {
    const url = whatsAppOptInUrl({
      phone: "97 00 00 00",
      faculty: "FLLAC",
      filiere: "Anglais Études Africaines",
      newExams: true,
      revisionReminders: true,
      examReminders: false,
    });
    expect(url).toMatch(/^https:\/\/wa\.me\/22997000000\?text=/);
    const message = decodeURIComponent(url.split("?text=")[1]);
    expect(message).toContain("FLLAC");
    expect(message).toContain("nouvelles épreuves");
    expect(message).toContain("+22997000000");
    expect(message).not.toContain("J-7");
  });
});

describe("plan personnel d'examens", () => {
  it("ajoute, trie et retire les dates déclarées par l'étudiant", () => {
    addPlannedExam("user-1", "Physique", "2027-01-10");
    const added = addPlannedExam("user-1", "Algorithmique", "2026-12-29");
    const listed = listPlannedExams("user-1");
    expect(listed.map((exam) => exam.subject)).toEqual(["Algorithmique", "Physique"]);

    removePlannedExam("user-1", added.id);
    expect(listPlannedExams("user-1").map((exam) => exam.subject)).toEqual(["Physique"]);
  });

  it("refuse une matière vide ou une date invalide", () => {
    expect(() => addPlannedExam("user-1", "  ", "2026-12-29")).toThrow();
    expect(() => addPlannedExam("user-1", "Maths", "29/12/2026")).toThrow();
  });

  it("compte à rebours en jours calendaires", () => {
    expect(daysUntil("2026-12-26", NOW)).toBe(0);
    expect(daysUntil("2027-01-02", NOW)).toBe(7);
    expect(daysUntil("2026-12-20", NOW)).toBe(-6);
    expect(countdownLabel(0)).toBe("Aujourd'hui");
    expect(countdownLabel(1)).toBe("Demain");
    expect(countdownLabel(7)).toBe("J-7");
  });

  it("l'objectif de la semaine suit les examens proches, sinon l'onboarding", () => {
    const user = { subjects: ["Algorithmique", "Analyse"] };
    const soon = weeklyFocus(user, [{ id: "e1", subject: "Physique", dateISO: "2026-12-29" }], NOW);
    expect(soon).toEqual([{ subject: "Physique", dateISO: "2026-12-29", daysUntil: 3 }]);

    const fallback = weeklyFocus(user, [{ id: "e2", subject: "Chimie", dateISO: "2027-03-01" }], NOW);
    expect(fallback.map((item) => item.subject)).toEqual(["Algorithmique", "Analyse"]);
  });
});

describe("quiz du jour et série", () => {
  it("choisit une matière de la banque déclarée à l'onboarding, de façon déterministe", () => {
    const user = {
      subjects: ["Algorithmique"],
      faculty: "FAST" as const,
      department: "Mathématiques",
      filiere: "Mathématiques",
    };
    const first = dailyChallengeFor(user, NOW);
    const second = dailyChallengeFor(user, NOW);
    expect(first?.subject).toBe("Algorithmique");
    expect(first).toEqual(second);
    expect(first?.questionCount).toBeGreaterThan(0);
  });

  it("ne fabrique aucun quiz hors banque disponible", () => {
    const user = {
      subjects: ["Grammaire anglaise"],
      faculty: "FLLAC" as const,
      department: "Anglais",
      filiere: "Anglais Études Africaines",
    };
    expect(dailyChallengeFor(user, NOW)).toBeNull();
  });

  it("calcule la série depuis les tentatives réelles uniquement", () => {
    expect(computeStreakDays([isoDaysAgo(0), isoDaysAgo(1), isoDaysAgo(2)], NOW)).toBe(3);
    expect(computeStreakDays([isoDaysAgo(0), isoDaysAgo(3)], NOW)).toBe(1);
    expect(computeStreakDays([isoDaysAgo(1), isoDaysAgo(2)], NOW)).toBe(2);
    expect(computeStreakDays([], NOW)).toBe(0);
    expect(hasActivityToday([isoDaysAgo(0)], NOW)).toBe(true);
    expect(hasActivityToday([isoDaysAgo(1)], NOW)).toBe(false);
  });

  it("un quiz soumis alimente l'XP et la série du profil local", async () => {
    await authService.register({
      prenom: "Awa",
      nom: "Diop",
      email: "awa.retention@uac.bj",
      password: "mot-de-passe",
      role: "learner",
      matricule: "22334455",
      faculty: "FAST",
      department: "Mathématiques",
      subjects: ["Algorithmique"],
    });

    const quiz = await quizService.generate({
      source: "topic",
      topic: "Algorithmique",
      subject: "Algorithmique",
      faculty: "FAST",
      difficulty: "Débutant",
      questionCount: 2,
      mode: "qcm",
    });
    const result = await quizService.submitAttempt({
      quizId: quiz.id,
      answers: quiz.questions.map((question) => ({
        questionId: question.id,
        value: question.type === "qcm" ? (question.correctOptionIndex ?? 0) : true,
      })),
      durationSeconds: 60,
    });
    expect(result.score).toBeGreaterThan(0);

    const session = await authService.getSession();
    expect(session?.user.level.xp).toBeGreaterThanOrEqual(result.score);
    expect(session?.user.level.xp).toBeGreaterThan(0);
    expect(session?.user.streakDays).toBe(1);
  });
});

describe("nouvelles épreuves (détection locale)", () => {
  it("pose une référence au premier passage, puis notifie les nouveautés de la faculté", async () => {
    const fastExams = PUBLISHED_EXAMS.filter((exam) => exam.faculty === "FAST");
    expect(fastExams.length).toBeGreaterThan(1);
    const user = { id: "user-retention", faculty: "FAST" as const };

    // Premier passage : référence, aucune alerte rétroactive.
    expect(await notificationService.syncNewExamsForUser(user)).toBe(0);
    expect(await notificationService.syncNewExamsForUser(user)).toBe(0);

    // On simule une parution : la référence ne contient plus la première épreuve FAST.
    const key = `known-exam-ids:${user.id}`;
    localStore.write(
      key,
      fastExams.slice(1).map((exam) => exam.id),
    );
    expect(await notificationService.syncNewExamsForUser(user)).toBe(1);

    const { items } = await notificationService.list();
    const alert = items.find((item) => item.type === "exam");
    expect(alert?.title).toContain("nouvelle(s) épreuve(s)");
    expect(alert?.href).toBe("/dashboard/epreuves?faculte=FAST");

    // La référence a avancé : pas de doublon au passage suivant.
    expect(await notificationService.syncNewExamsForUser(user)).toBe(0);
  });

  it("respecte le refus des alertes de nouvelles épreuves", async () => {
    const user = {
      id: "user-optout",
      faculty: "FAST" as const,
      whatsappAlerts: {
        phone: "+22997000000",
        newExams: false,
        revisionReminders: true,
        examReminders: true,
      },
    };
    await notificationService.syncNewExamsForUser(user);
    const key = `known-exam-ids:${user.id}`;
    localStore.write(key, []);
    await notificationService.syncNewExamsForUser(user);
    const { items } = await notificationService.list();
    expect(items.some((item) => item.type === "exam")).toBe(false);
  });
});

describe("partage WhatsApp d'une épreuve", () => {
  it("compose le message avec titre, faculté et lien vers la fiche", () => {
    const text = buildExamShareText(
      { title: "Algorithmique — Examen final", faculty: "FAST", level: "L2", academicYear: "2023-2024", id: "epr-001" },
      "https://campusly.example",
    );
    expect(text).toContain("Algorithmique — Examen final");
    expect(text).toContain("https://campusly.example/dashboard/epreuves/epr-001");
  });
});
