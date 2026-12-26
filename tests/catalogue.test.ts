import { describe, expect, it } from "vitest";
import { ACADEMIC_CATALOGUE, catalogueSubjects, facultyCatalogue } from "@/services/mocks/fixtures/catalogue";
import fs from "node:fs";
import path from "node:path";
import { DEPARTMENTS_BY_FACULTY, FACULTIES } from "@/types";
import { examService } from "@/services/examService";
import { PUBLISHED_EXAMS, PUBLISHED_EXAM_COUNTS } from "@/services/mocks/fixtures/exams";
import { PLATFORM_STATS } from "@/config/site";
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
 *  - le périmètre documenté aujourd'hui (FLLAC — Anglais, maquette 2024)
 *    garde ses comptes par niveau/semestre (119 matières, sans code d'UE
 *    attribué : l'appariement UE ↔ élément est illisible dans la source).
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

  it("FLLAC — Anglais : maquette 2024 complète (119 matières, L1 → M2)", () => {
    const anglais = catalogueSubjects("FLLAC", "Anglais");
    const count = (level: LicenceLevel, semester: Semester) =>
      anglais.filter((subject) => subject.level === level && subject.semester === semester).length;
    expect(count("L1", "S1")).toBe(11);
    expect(count("L1", "S2")).toBe(9);
    expect(count("L2", "S1")).toBe(10);
    expect(count("L2", "S2")).toBe(12);
    expect(count("L3", "S1")).toBe(14);
    expect(count("L3", "S2")).toBe(16);
    expect(count("M1", "S1")).toBe(15);
    expect(count("M1", "S2")).toBe(18);
    expect(count("M2", "S1")).toBe(13);
    expect(count("M2", "S2")).toBe(1);
    expect(anglais).toHaveLength(119);
    const titles = new Set(anglais.map((subject) => subject.title));
    expect(titles.has("Grammaire anglaise")).toBe(true);
    expect(titles.has("Introduction au Droit")).toBe(true);
    expect(titles.has("Lexicologie")).toBe(true);
    expect(titles.has("Mémoire de Master")).toBe(true);
  });

  it("FLLAC — Lettres Modernes : un cours vérifié (syllabus THS1601), le reste honnêtement vide", () => {
    const lm = catalogueSubjects("FLLAC", "Lettres Modernes");
    expect(lm).toHaveLength(1);
    expect(lm[0]).toMatchObject({
      title: "Théâtre et pratiques théâtrales au Bénin depuis 1990",
      ueCode: "THS1601",
      level: "L3",
      semester: "S2",
    });
    expect(catalogueSubjects("FLLAC", "Études Germaniques")).toEqual([]);
    expect(catalogueSubjects("FAST")).toEqual([]);
    expect(facultyCatalogue("FLLAC")?.departments.map((d) => d.name)).toContain("Anglais");
  });

  it("bibliothèque : le service applicatif sert exactement le catalogue publié", async () => {
    const { total } = await examService.list({});
    expect(total).toBe(PUBLISHED_EXAMS.length);
    const facultyCodes = new Set(FACULTIES.map((f) => f.code));
    for (const exam of PUBLISHED_EXAMS) {
      expect(exam.title.trim()).not.toBe("");
      expect(exam.subject.trim()).not.toBe("");
      expect(exam.downloads).toBeGreaterThanOrEqual(0);
      expect(facultyCodes.has(exam.faculty)).toBe(true);
      // Provenance PAESE-UAC : chaque épreuve publiée pointe sur l'archive.
      const sourceUrl = exam.sourceUrl;
      expect(sourceUrl).toMatch(
        /^(\/documents\/paese\/\d+\.pdf|https:\/\/bu-uac\.org\/epreuves\/\d+\/link)$/,
      );
      if (sourceUrl?.startsWith("/documents/")) {
        // Copie locale annoncée : le fichier doit exister dans public/.
        expect(fs.existsSync(path.join(process.cwd(), "public", sourceUrl))).toBe(true);
      }
      expect(exam.contributorName).toContain("PAESE");
      // PAESE ne publie ni semestre ni nombre de pages : jamais devinés.
      expect(exam.semester).toBeNull();
      expect(exam.pages).toBeUndefined();
    }
    // Répartition du relevé PAESE du 26/12/2026 (voir docs/CATALOGUE_UAC.md) :
    // toutes les facultés du référentiel, y compris celles sans épreuve.
    expect(PUBLISHED_EXAM_COUNTS).toEqual({
      FAST: 114, FASEG: 108, FADESP: 0, EPAC: 0, FSS: 0, FSA: 0,
      ENEAM: 115, FLLAC: 0, FASHS: 110, INJEPS: 169,
    });
    // Compteur d'accueil synchronisé avec le catalogue publié.
    expect(PLATFORM_STATS.exams).toBe(PUBLISHED_EXAMS.length);
  });
});
