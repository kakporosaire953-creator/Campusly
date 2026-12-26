/**
 * quizService — génération locale depuis la banque Campusly
 * --------------------------------------------------------------------------
 * La banque contient des questions rédigées pour l'application ; aucune
 * question n'est inventée. Une série peut contenir jusqu'à 500 questions :
 * au-delà de la taille de la banque de la matière, les questions repassent
 * avec leurs options remélangées (entraînement répété), jamais d'énoncés
 * fabriqués. La génération IA depuis un document sera un endpoint serveur
 * dédié (POST /api/quizzes/generate) quand le module IA sera branché.
 */

import type {
  Quiz,
  QuizAnswerInput,
  QuizAttemptInput,
  QuizAttemptResult,
  QuizGenerationInput,
  QuizQuestion,
  QuizQuestionResult,
  QuizServiceContract,
} from "@/types";
import { ApiError } from "./api/client";
import { QUIZ_BANK } from "./data/quizzes";
import { computeLevel } from "./data/users";
import { authService } from "./authService";
import { computeStreakDays } from "./retentionService";
import { localDelay, localStore, nowIso, uid } from "./localStore";

const GENERATED_KEY = "quizzes";
const ATTEMPTS_KEY = "quiz-attempts";

/** Nombre maximal de questions par série générée (page Révision). */
export const MAX_QUIZ_QUESTIONS = 500;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

function findQuestionBank(subject: string): QuizQuestion[] | null {
  const needle = normalizeText(subject.trim());
  const key = Object.keys(QUIZ_BANK).find((candidate) => {
    const bankKey = normalizeText(candidate);
    return needle.includes(bankKey) || bankKey.includes(needle);
  });
  return key ? QUIZ_BANK[key] ?? null : null;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

/** Copie d'une question avec options remélangées de façon déterministe (QCM). */
function variantQuestion(question: QuizQuestion, index: number): QuizQuestion {
  const copy: QuizQuestion = { ...question, id: `q-${index}-${uid("q")}` };
  if (
    question.type === "qcm" &&
    question.options &&
    question.options.length > 1 &&
    typeof question.correctOptionIndex === "number"
  ) {
    const random = seededRandom(9_876_543 + index * 97);
    const tagged = question.options.map((option, optionIndex) => ({
      option,
      wasCorrect: optionIndex === question.correctOptionIndex,
    }));
    for (let i = tagged.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    copy.options = tagged.map((item) => item.option);
    copy.correctOptionIndex = tagged.findIndex((item) => item.wasCorrect);
  }
  return copy;
}

/**
 * Compose exactement `count` questions : la banque dans l'ordre pour le
 * premier passage, puis des passages répétés aux options remélangées.
 */
function composeQuestions(bank: QuizQuestion[], count: number): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  let round = 0;
  while (questions.length < count && bank.length > 0) {
    const offset = bank.length > 0 ? round % bank.length : 0;
    const rotated = [...bank.slice(offset), ...bank.slice(0, offset)];
    for (const question of rotated) {
      if (questions.length >= count) break;
      questions.push(variantQuestion(question, questions.length));
    }
    round += 1;
  }
  return questions;
}

class QuizService implements QuizServiceContract {
  private allQuizzes(): Quiz[] {
    return localStore.read<Quiz[]>(GENERATED_KEY, []);
  }

  async generate(input: QuizGenerationInput): Promise<Quiz> {
    await localDelay(600);
    if (!input.subject?.trim()) {
      throw ApiError.of("VALIDATION", "Indiquez une matière pour générer un quiz.", { subject: "Champ obligatoire" });
    }
    if (!Number.isInteger(input.questionCount) || input.questionCount < 1 || input.questionCount > MAX_QUIZ_QUESTIONS) {
      throw ApiError.of("VALIDATION", `Le nombre de questions doit être compris entre 1 et ${MAX_QUIZ_QUESTIONS}.`);
    }

    const bank = findQuestionBank(input.subject);
    if (!bank || bank.length === 0) {
      throw ApiError.of(
        "AI_UNAVAILABLE",
        `Aucune question en banque pour « ${input.subject.trim()} » pour le moment (banque : ${Object.keys(QUIZ_BANK).join(", ")}). La génération IA serveur arrive avec le module IA.`,
      );
    }

    const questions = composeQuestions(bank, input.questionCount);

    const quiz: Quiz = {
      id: uid("quiz"),
      title: `${input.subject} — ${input.difficulty}`,
      subject: input.subject,
      faculty: input.faculty,
      difficulty: input.difficulty,
      mode: input.mode,
      questions,
      origin: "bank",
      createdAt: nowIso(),
      estimatedMinutes: Math.max(3, questions.length * 2),
    };

    localStore.write(GENERATED_KEY, [quiz, ...localStore.read<Quiz[]>(GENERATED_KEY, [])]);
    return quiz;
  }

  async getById(quizId: string): Promise<Quiz> {
    await localDelay(80);
    const quiz = this.allQuizzes().find((item) => item.id === quizId);
    if (!quiz) throw ApiError.of("NOT_FOUND", "Quiz introuvable.");
    return quiz;
  }

  async submitAttempt(input: QuizAttemptInput): Promise<QuizAttemptResult> {
    await localDelay(400);
    const quiz = await this.getById(input.quizId);

    const results: QuizQuestionResult[] = quiz.questions.map((question) => {
      const answer = input.answers.find((item) => item.questionId === question.id);
      const earned = this.gradeQuestion(question, answer);
      return {
        questionId: question.id,
        prompt: question.prompt,
        correct: earned === question.points,
        earnedPoints: earned,
        maxPoints: question.points,
        explanation: question.explanation,
      };
    });

    const score = results.reduce((total, item) => total + item.earnedPoints, 0);
    const total = results.reduce((sum, item) => sum + item.maxPoints, 0);
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;

    const result: QuizAttemptResult = {
      attemptId: uid("attempt"),
      quizId: quiz.id,
      quizTitle: quiz.title,
      score,
      total,
      percent,
      passed: percent >= 60,
      durationSeconds: input.durationSeconds,
      completedAt: nowIso(),
      questions: results,
      creditsSpent: 0,
    };

    const attempts = localStore.read<QuizAttemptResult[]>(ATTEMPTS_KEY, []);
    const stored = [result, ...attempts].slice(0, 30);
    localStore.write(ATTEMPTS_KEY, stored);

    // Progression réelle : les points du quiz alimentent l'XP du profil et
    // la série se recalcule depuis les tentatives (jours calendaires
    // consécutifs). Sans session, la tentative reste conservée.
    try {
      const session = await authService.getSession();
      if (session) {
        const xp = (session.user.level?.xp ?? 0) + score;
        await authService.updateProfile({
          level: computeLevel(xp),
          streakDays: computeStreakDays(stored.map((attempt) => attempt.completedAt)),
        });
      }
    } catch {
      /* session absente ou expirée : aucune progression à mettre à jour */
    }
    return result;
  }

  async attempts(quizId?: string): Promise<QuizAttemptResult[]> {
    await localDelay(70);
    const attempts = localStore.read<QuizAttemptResult[]>(ATTEMPTS_KEY, []);
    return quizId ? attempts.filter((attempt) => attempt.quizId === quizId) : attempts;
  }

  /** Dernière tentative enregistrée (pour le tableau de bord). */
  lastAttempt(): QuizAttemptResult | null {
    const attempts = localStore.read<QuizAttemptResult[]>(ATTEMPTS_KEY, []);
    return attempts[0] ?? null;
  }

  private gradeQuestion(
    question: Quiz["questions"][number],
    answer: QuizAnswerInput | undefined,
  ): number {
    if (!answer) return 0;
    if (question.type === "qcm") {
      return Number(answer.value) === question.correctOptionIndex ? question.points : 0;
    }
    if (question.type === "true_false") {
      return Boolean(answer.value) === Boolean(question.correctBoolean) ? question.points : 0;
    }
    const text = String(answer.value ?? "").toLowerCase();
    const keywords = question.keywords ?? [];
    if (keywords.length === 0) return 0;
    const matches = keywords.filter((keyword) => text.includes(keyword.toLowerCase())).length;
    if (matches >= 2) return question.points;
    if (matches === 1) return Math.round(question.points * 0.5);
    return 0;
  }
}

export const quizService = new QuizService();
