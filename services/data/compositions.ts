/**
 * Compositions surveillées — aucune composition n'est hébergée par défaut.
 * --------------------------------------------------------------------------
 * Il n'existe plus d'épreuve de démonstration : la liste est vide tant
 * qu'aucun enseignant n'a créé de composition via le backend (module
 * compositions à migrer). Les copies soumises restent locales en attendant.
 */

import type { Composition, CompositionCopy } from "@/types";

export const COMPOSITIONS: Composition[] = [];

/** Copies : aucune au départ, la salle d'examen les crée localement. */
export const COPIES: CompositionCopy[] = [];
