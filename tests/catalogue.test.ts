import { describe, expect, it } from "vitest";
import { ACADEMIC_CATALOGUE, catalogueSubjects, facultyCatalogue } from "@/services/mocks/fixtures/catalogue";
import { DEPARTMENTS_BY_FACULTY, FACULTIES } from "@/types";
import type { LicenceLevel, Semester } from "@/types/exam";

/**
 * Catalogue académique de l'UAC (services/mocks/fixtures/catalogue.ts).
 *
 * Garde-fous de cohérence :
 *  - les dix facultés du référentiel (`FACULTIES`) sont cataloguées, sans doublon ;
 *  - `DEPARTMENTS_BY_FACULTY` (types/auth.ts, utilisé par les formulaires)
 *    reprend EXACTEMENT les noms de départements du catalogue, dans le même
 *    ordre : corriger un nom impose de toucher les deux listes, et ce test
 *    échoue sinon ;
 *  - chaque faculté déclare au moins une source ;
 *  - les matières connues sont structurellement valides (intitulé non vide,
 *    niveau/semestre dans les référentiels, code d'UE bien formé quand il
 *    est présent) ;
 *  - le périmètre documenté aujourd'hui (FLLAC — Anglais) garde ses comptes :
 *    L1 S1 = 16 matières sous 7 UE codées, L2 = 29 matières sans code.
 */

const LEVELS: readonly LicenceLevel[] = ["L1", "L2", "L3", "M1", "M2"];
const SEMESTERS: readonly Semester[] = ["S1", "S2"];

describe("catalogue académique", () => {
  it("couvre exactement les facultés du référentiel, sans doublon", () => {
    const codes = ACADEMIC_CATALOGUE.map((entry) => entry.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect([...codes].sort()).toEqual(FACULTIES.map((f) => f.code).sort());
  });

  it("DEPARTMENTS_BY_FACULTY reprend exactement les départements du catalogue", () => {
    for (const entry of ACADEMIC_CATALOGUE) {
      const names = entry.departments.map((dept) => dept.name);
      expect(DEPARTMENTS_BY_FACULTY[entry.code], `départements ${entry.code}`).toEqual(names);
      expect(new Set(names).size, `départements uniques ${entry.code}`).toBe(names.length);
      for (const name of names) expect(name.trim()).not.toBe("");
    }
  });

  it("chaque faculté déclare au moins une source", () => {
    for (const entry of ACADEMIC_CATALOGUE) {
      expect(entry.sources.length, `sources ${entry.code}`).toBeGreaterThan(0);
      for (const source of entry.sources) expect(source).toMatch(/^https?:\/\//);
    }
  });

  it("les matières connues sont valides et bien formées", () => {
    for (const entry of ACADEMIC_CATALOGUE) {
      for (const dept of entry.departments) {
        for (const subject of dept.subjects ?? []) {
          expect(subject.title.trim(), `${entry.code}/${dept.name}`).not.toBe("");
          expect(LEVELS).toContain(subject.level);
          expect(SEMESTERS).toContain(subject.semester);
          if (subject.ueCode) expect(subject.ueCode).toMatch(/^[A-Z]{3,4}\d{4}$/);
        }
      }
    }
  });

  it("FLLAC — Anglais : L1 S1 codé (16 matières, 7 UE) et L2 documenté sans codes", () => {
    const anglais = catalogueSubjects("FLLAC", "Anglais");
    const l1s1 = anglais.filter((s) => s.level === "L1" && s.semester === "S1");
    expect(l1s1).toHaveLength(16);
    expect(new Set(l1s1.map((s) => s.ueCode))).toEqual(
      new Set(["ANG1161", "ANG1162", "ANG1163", "ANG1164", "ANG1165", "ANG1166", "ANG1167"]),
    );
    const l2 = anglais.filter((s) => s.level === "L2");
    expect(l2).toHaveLength(29);
    expect(l2.every((s) => !s.ueCode)).toBe(true);
    expect(anglais).toHaveLength(45);
  });

  it("un périmètre non documenté renvoie honnêtement zéro matière", () => {
    expect(catalogueSubjects("FAST")).toEqual([]);
    expect(catalogueSubjects("FLLAC", "Lettres Modernes")).toEqual([]);
    expect(facultyCatalogue("FLLAC")?.departments.map((d) => d.name)).toContain("Anglais");
  });
});
