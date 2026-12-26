/**
 * Niveau académique et états vides de suivi
 * ---------------------------------------------------------------------------
 * Aucun compte n'est pré-créé : les seuls profils sont ceux inscrits via le
 * formulaire (voir `services/authService.ts`, registre local du navigateur).
 * Ce module ne contient donc que le calcul de niveau et les états initiaux
 * vides : aucune activité, aucun sujet faible ou fort, aucun objectif tant
 * que l'utilisateur n'a rien enregistré lui-même.
 */

import type { AcademicLevel } from "@/types";

export function computeLevel(xp: number): AcademicLevel {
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

export const WEAK_TOPICS: Array<{ subject: string; mastery: number; priority: "Haute" | "Moyenne" }> = [];

export const STRONG_TOPICS: Array<{ subject: string; mastery: number }> = [];

export const WEEKLY_GOAL = { target: 0, current: 0, period: "Aucune révision enregistrée" };
