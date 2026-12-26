/**
 * Campusly — configuration des langues.
 * ---------------------------------------------------------------------------
 * Deux langues d'interface (français et anglais), le français par défaut.
 *
 * Décision d'ouverture : la plateforme ne propose que ces deux langues.
 * Les cinq autres dictionnaires (es, de, zh-CN, fon, yo) ont été retirés ;
 * un cookie `campusly.lang` ancien portant l'une d'elles retombe sur le
 * français (`isLocale` ne la reconnaît plus).
 *
 * Choix d'architecture : **aucun préfixe d'URL**. La langue est une
 * préférence (cookie + `localStorage`), exactement comme l'apparence. Aucune
 * URL existante ne change, aucune arborescence `app/` n'est dupliquée. Le
 * rendu lit la langue côté serveur, donc `<html lang>`, `<title>` et les
 * `meta` sont corrects dès la première réponse HTTP (pas de mélange de
 * langues, pas de flash).
 *
 * Le prix assumé : les pages dépendent du cookie, donc du rendu dynamique.
 * Les équivalents linguistiques sont déclarés en `hreflang` (voir
 * `lib/i18n/metadata.ts`) pour rester indexables.
 */

export const LOCALES = ["fr", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "fr";

/** Cookie qui porte la préférence, lu au rendu serveur. */
export const LOCALE_COOKIE = "campusly.lang";

/** Durée de vie du cookie (un an). */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export interface LocaleConfig {
  code: Locale;
  /** Nom de la langue **dans sa propre écriture** — jamais un drapeau :
   *  un drapeau désigne un pays, pas une langue. */
  native: string;
  /** Nom en français, pour les lecteurs d'écran d'une autre langue. */
  french: string;
  /** Code BCP-47 complet, pour `lang`, `hreflang` et `Intl`. */
  bcp47: string;
  /** Sens d'écriture — LTR pour les deux langues proposées. */
  dir: "ltr" | "rtl";
  /** Abréviation affichée dans la capsule du header (2 à 3 caractères). */
  short: string;
  /** Fuseau et formats : une date doit se lire comme dans la langue. */
  dateLocale: string;
  /** Devise affichée dans l'interface (le montant n'est jamais converti). */
  currency: string;
  /**
   * Pile système ajoutée APRÈS les fontes de marque. Conservé pour les
   * futures langues ; le français et l'anglais n'en ont pas besoin
   * (latin de base couvert par Baloo 2 / Manrope).
   */
  fontFallback?: string;
  /** Vrai si les traductions n'ont pas pu être validées par un locuteur. */
  needsLinguisticReview: boolean;
}

export const LOCALE_CONFIG: Record<Locale, LocaleConfig> = {
  fr: {
    code: "fr",
    native: "Français",
    french: "Français",
    bcp47: "fr-BJ",
    dir: "ltr",
    short: "FR",
    dateLocale: "fr-FR",
    currency: "XOF",
    needsLinguisticReview: false,
  },
  en: {
    code: "en",
    native: "English",
    french: "Anglais",
    bcp47: "en",
    dir: "ltr",
    short: "EN",
    dateLocale: "en-GB",
    currency: "XOF",
    needsLinguisticReview: false,
  },
};

/** Ordre d'affichage dans le panneau de préférences. */
export const LOCALE_ORDER: readonly Locale[] = LOCALES;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function localeConfig(locale: Locale): LocaleConfig {
  return LOCALE_CONFIG[locale] ?? LOCALE_CONFIG[DEFAULT_LOCALE];
}
