/**
 * Banque de questions Campusly
 * ---------------------------------------------------------------------------
 * Questions rédigées pour l'application, servies par matière aux modes
 * d'apprentissage. La génération IA depuis un document arrivera côté
 * backend ; en attendant, aucun énoncé n'est inventé.
 */

import type { QuizQuestion } from "@/types";

const ALGO_QUESTIONS: QuizQuestion[] = [
  {
    id: "aq1",
    type: "qcm",
    prompt: "Quelle structure garantit une recherche en O(log n) dans un arbre équilibré ?",
    options: [
      { id: "a", label: "Un tas binaire" },
      { id: "b", label: "Un arbre AVL" },
      { id: "c", label: "Une liste chaînée" },
      { id: "d", label: "Une table de hachage" },
    ],
    correctOptionIndex: 1,
    points: 4,
    explanation: "L'AVL maintient un facteur d'équilibre borné, donc une hauteur logarithmique.",
    concept: "Arbres équilibrés",
  },
  {
    id: "aq2",
    type: "true_false",
    prompt: "Le tri par insertion est plus rapide que le tri fusion sur un tableau déjà presque trié.",
    correctBoolean: true,
    points: 4,
    explanation: "Sur une entrée presque triée, l'insertion est en O(n), alors que le tri fusion reste en O(n log n).",
    concept: "Algorithmes de tri",
  },
  {
    id: "aq3",
    type: "qcm",
    prompt: "Quelle affirmation sur la complexité spatiale d'un parcours en largeur est exacte ?",
    options: [
      { id: "a", label: "Elle est toujours O(1)" },
      { id: "b", label: "Elle est proportionnelle à la largeur du graphe" },
      { id: "c", label: "Elle est proportionnelle à la profondeur" },
      { id: "d", label: "Elle est exponentielle" },
    ],
    correctOptionIndex: 1,
    points: 4,
    explanation: "La file du BFS contient au plus l'ensemble des sommets d'un niveau.",
    concept: "Parcours de graphes",
  },
  {
    id: "aq4",
    type: "open",
    prompt: "Expliquez le principe de la mémoïsation et donnez un exemple d'usage.",
    keywords: ["cache", "sous-problème", "répétition", "fibonacci", "tableau"],
    points: 4,
    explanation:
      "La mémoïsation stocke le résultat des sous-problèmes déjà résolus. Exemple classique : Fibonacci en O(n).",
    concept: "Programmation dynamique",
  },
  {
    id: "aq5",
    type: "qcm",
    prompt: "Le pire cas du tri rapide est atteint lorsque :",
    options: [
      { id: "a", label: "Le pivot est toujours médian" },
      { id: "b", label: "Le pivot est toujours le plus petit ou le plus grand" },
      { id: "c", label: "Le tableau contient des doublons" },
      { id: "d", label: "Le tableau est de taille paire" },
    ],
    correctOptionIndex: 1,
    points: 4,
    explanation: "Un pivot extrême produit une partition 0 / n-1, d'où O(n²).",
    concept: "Algorithmes de tri",
  },
];

const ANALYSE_QUESTIONS: QuizQuestion[] = [
  {
    id: "an1",
    type: "true_false",
    prompt: "Toute suite convergente est bornée.",
    correctBoolean: true,
    points: 4,
    explanation: "La convergence implique la bornitude (réciproque fausse).",
    concept: "Suites",
  },
  {
    id: "an2",
    type: "qcm",
    prompt: "La série de terme général 1/n diverge car :",
    options: [
      { id: "a", label: "Elle est géométrique de raison 1" },
      { id: "b", label: "C'est une série de Riemann d'exposant 1" },
      { id: "c", label: "Son terme général tend vers 1" },
      { id: "d", label: "Elle est alternée" },
    ],
    correctOptionIndex: 1,
    points: 4,
    explanation: "Riemann diverge pour α ≤ 1.",
    concept: "Séries",
  },
  {
    id: "an3",
    type: "open",
    prompt: "Énoncez le théorème des accroissements finis.",
    keywords: ["continue", "dérivable", "intervalle", "pente", "moyenne"],
    points: 4,
    explanation:
      "Si f est continue sur [a,b] et dérivable sur ]a,b[, il existe c tel que f'(c) = (f(b)-f(a))/(b-a).",
    concept: "Dérivation",
  },
];

export const QUIZ_BANK: Record<string, QuizQuestion[]> = {
  Algorithmique: ALGO_QUESTIONS,
  Analyse: ANALYSE_QUESTIONS,
  "Bases de données": [
    {
      id: "bd1",
      type: "qcm",
      prompt: "Quelle forme normale élimine les dépendances transitives ?",
      options: [
        { id: "a", label: "1FN" },
        { id: "b", label: "2FN" },
        { id: "c", label: "3FN" },
        { id: "d", label: "BCNF" },
      ],
      correctOptionIndex: 2,
      points: 4,
      explanation: "La 3FN exige l'absence de dépendance transitive d'un attribut non-clé.",
      concept: "Normalisation",
    },
    {
      id: "bd2",
      type: "true_false",
      prompt: "Une clé primaire peut contenir plusieurs colonnes.",
      correctBoolean: true,
      points: 4,
      explanation: "C'est une clé composée.",
      concept: "Modélisation",
    },
  ],
};
