/**
 * userService — fonctionnement local en attendant le backend du module
 * Assemble les view models des tableaux de bord à partir des données locales
 * et du profil connecté (backend). En production, ces agrégats seront calculés par
 * le Worker (requêtes D1) pour éviter d'exposer des données inutiles.
 *
 * Endpoints futurs : GET /api/me/dashboard, GET /api/teacher/dashboard,
 * GET /api/admin/overview.
 */

import type {
  ActivityEntry,
  AdminOverview,
  LearnerDashboard,
  MasteryTopic,
  TeacherDashboard,
  TeacherClassSummary,
} from "@/types";
import { authService } from "./authService";
import { creditService } from "./creditService";
import { classroomService } from "./classroomService";
import { compositionService } from "./compositionService";
import { examService } from "./examService";
import { quizService } from "./quizService";
import { notificationService } from "./notificationService";
import { localDelay } from "./localStore";
import { computeLevel } from "./data/users";
import { ApiError } from "./api/client";

const EMPTY_ACTIVITIES: ActivityEntry[] = [];

class UserService {
  async getLearnerDashboard(): Promise<LearnerDashboard> {
    await localDelay(160);
    const session = await authService.getSession();
    if (!session) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");

    const [exams, classrooms, compositions, attempts] = await Promise.all([
      examService.list({ faculty: session.user.faculty, pageSize: 3 }),
      classroomService.list(),
      compositionService.list(),
      quizService.attempts(),
    ]);

    const lastAttempt = attempts[0] ?? quizService.lastAttempt();

    // Boucle de retour : signaler les épreuves publiées depuis la dernière
    // visite dans la faculté de l'étudiant (référence posée au 1er passage).
    await notificationService.syncNewExamsForUser(session.user).catch(() => 0);

    return {
      user: { ...session.user, level: computeLevel(session.user.level.xp) },
      level: computeLevel(session.user.level.xp),
      streakDays: session.user.streakDays,
      credits: (await creditService.getBalance()).balance,
      weeklyGoal: { target: 0, current: 0, period: "Aucune révision enregistrée" },
      // Aucun chapitre « en cours » n'est inventé : la carte n'apparaît que
      // lorsqu'une tentative réelle existe.
      lastActivity: lastAttempt
        ? {
            title: lastAttempt.quizTitle,
            chapter: "Dernière tentative enregistrée",
            progressPercent: Math.round((lastAttempt.score / Math.max(1, lastAttempt.total)) * 100),
          }
        : null,
      // Aucun niveau de maîtrise n'est estimé sans tentatives analysées
      // par notion côté serveur : listes vides plutôt que données inventées.
      weakTopics: [] as MasteryTopic[],
      strongTopics: [] as MasteryTopic[],
      recentActivities: lastAttempt
        ? [
            {
              id: lastAttempt.attemptId,
              type: "quiz",
              title: `Quiz — ${lastAttempt.quizTitle}`,
              detail: `Score ${lastAttempt.score}/${lastAttempt.total}`,
              occurredAt: lastAttempt.completedAt,
              icon: lastAttempt.passed ? "fa-solid fa-circle-check" : "fa-solid fa-circle-xmark",
              tone: lastAttempt.passed ? "success" : "danger",
            },
            ...EMPTY_ACTIVITIES,
          ]
        : EMPTY_ACTIVITIES,
      upcomingCompositions: compositions.filter((item) => item.status !== "closed"),
      classrooms,
      recommendedExams: exams.items,
      lastAttempt: lastAttempt ?? null,
    };
  }

  async getTeacherDashboard(): Promise<TeacherDashboard> {
    await localDelay(180);
    const session = await authService.getSession();
    if (!session) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");

    const [classrooms, compositions, copies] = await Promise.all([
      classroomService.list(),
      compositionService.list(),
      compositionService.copies(),
    ]);

    const classes: TeacherClassSummary[] = classrooms.map((classroom) => ({
      classroom,
      average: classroom.average,
      pendingSubmissions: classroom.assignments?.reduce(
        (sum, assignment) => sum + Math.max(0, assignment.expectedCount - assignment.submissionsCount),
        0,
      ) ?? 0,
    }));

    const pendingReviews = copies.filter((copy) => copy.validation === "pending_review").length;

    return {
      user: session.user,
      classes,
      totals: {
        students: classrooms.reduce((sum, classroom) => sum + classroom.studentsCount, 0),
        activeClassrooms: classrooms.length,
        compositionsLive: compositions.filter((item) => item.status === "live").length,
        pendingReviews,
      },
      // Les alertes sont DÉRIVÉES de l'état réel de l'espace : une classe
      // annoncée « aucune » ne peut pas afficher en même temps un devoir
      // nominatif avec 41 rendus sur 68. Sans classe ni copie, il n'y a rien
      // à signaler — et on le dit.
      alerts:
        classrooms.length === 0
          ? []
          : [
              ...(pendingReviews > 0
                ? [
                    {
                      id: "alert-copies",
                      title: "Copies à valider",
                      message: `${pendingReviews} copie${pendingReviews > 1 ? "s" : ""} corrigée${
                        pendingReviews > 1 ? "s" : ""
                      } automatiquement attend${pendingReviews > 1 ? "ent" : ""} votre validation.`,
                      tone: "info" as const,
                    },
                  ]
                : []),
              ...classes
                .filter((entry) => entry.pendingSubmissions > 0)
                .slice(0, 2)
                .map((entry) => ({
                  id: `alert-${entry.classroom.id}`,
                  title: entry.classroom.name,
                  message: `${entry.pendingSubmissions} rendu${
                    entry.pendingSubmissions > 1 ? "s" : ""
                  } en attente de correction.`,
                  tone: "warning" as const,
                })),
            ],
      recentCopies: copies.slice(0, 4).map((copy) => ({
        id: copy.id,
        studentName: copy.studentName,
        compositionTitle: copy.compositionTitle,
        scoreOn20: copy.scoreOn20,
        submittedAt: copy.submittedAt,
        validation: copy.validation,
      })),
    };
  }

  async getAdminOverview(): Promise<AdminOverview> {
    await localDelay(200);
    const session = await authService.getSession();
    if (!session) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");
    if (session.user.role !== "admin") {
      throw ApiError.of("FORBIDDEN", "Panel administrateur réservé aux comptes administrateurs.");
    }

    // Compteurs réels lus sur le backend (comptes du serveur).
    return {
      totals: await authService.adminCounts(),
      contributions: { pending: 0, approved: 0, rejected: 0 },
      ai: { analysesThisMonth: 0, creditsConsumed: 0 },
      moderationQueue: [],
    };
  }
}

export const userService = new UserService();
