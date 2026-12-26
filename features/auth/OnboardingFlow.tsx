"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { DEPARTMENTS_BY_FACULTY, FACULTIES, type FacultyCode, type ProfileUpdateInput } from "@/types";
import { useSession } from "@/features/auth/SessionProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { authService } from "@/services/authService";
import { demoStore } from "@/services/mocks/store";
import { facultyCatalogue } from "@/services/mocks/fixtures/catalogue";

/**
 * Centres d'intérêt génériques, par faculté, quand la maquette du département
 * n'est pas encore collectée dans le catalogue officiel. Ce sont des
 * préférences déclaratives (pas des intitulés d'UE) : ils servent à
 * personnaliser les recommandations sans rien inventer.
 */
const GENERIC_INTERESTS: Record<FacultyCode, Array<{ id: string; label: string; icon: string }>> = {
  FAST: [
    { id: "maths", label: "Mathématiques", icon: "fa-solid fa-calculator" },
    { id: "physique", label: "Physique", icon: "fa-solid fa-atom" },
    { id: "chimie", label: "Chimie", icon: "fa-solid fa-flask" },
    { id: "biologie", label: "Biologie", icon: "fa-solid fa-dna" },
    { id: "geologie", label: "Sciences de la Terre", icon: "fa-solid fa-mountain" },
    { id: "biochimie", label: "Biochimie", icon: "fa-solid fa-vial" },
  ],
  FASEG: [
    { id: "micro", label: "Microéconomie", icon: "fa-solid fa-chart-line" },
    { id: "macro", label: "Macroéconomie", icon: "fa-solid fa-globe" },
    { id: "compta", label: "Comptabilité", icon: "fa-solid fa-book" },
    { id: "finance", label: "Finance", icon: "fa-solid fa-coins" },
    { id: "marketing", label: "Marketing", icon: "fa-solid fa-bullhorn" },
    { id: "stats", label: "Statistiques", icon: "fa-solid fa-chart-column" },
  ],
  FADESP: [
    { id: "droit-public", label: "Droit public", icon: "fa-solid fa-scale-balanced" },
    { id: "droit-prive", label: "Droit privé", icon: "fa-solid fa-handshake" },
    { id: "droit-int", label: "Droit international", icon: "fa-solid fa-globe" },
    { id: "science-po", label: "Science politique", icon: "fa-solid fa-landmark" },
    { id: "histoire-droit", label: "Histoire du droit", icon: "fa-solid fa-scroll" },
    { id: "relations-int", label: "Relations internationales", icon: "fa-solid fa-users" },
  ],
  EPAC: [
    { id: "gc", label: "Génie civil", icon: "fa-solid fa-building" },
    { id: "meca", label: "Mécanique", icon: "fa-solid fa-gears" },
    { id: "electro", label: "Électrotechnique", icon: "fa-solid fa-bolt" },
    { id: "info", label: "Informatique", icon: "fa-solid fa-code" },
    { id: "env", label: "Environnement", icon: "fa-solid fa-leaf" },
    { id: "maths-app", label: "Mathématiques appliquées", icon: "fa-solid fa-calculator" },
  ],
  FSS: [
    { id: "anatomie", label: "Anatomie", icon: "fa-solid fa-bone" },
    { id: "physio", label: "Physiologie", icon: "fa-solid fa-heart-pulse" },
    { id: "biochimie-sante", label: "Biochimie", icon: "fa-solid fa-flask" },
    { id: "pharma", label: "Pharmacologie", icon: "fa-solid fa-pills" },
    { id: "semio", label: "Sémiologie", icon: "fa-solid fa-stethoscope" },
    { id: "sante-publique", label: "Santé publique", icon: "fa-solid fa-users" },
  ],
  FSA: [
    { id: "agro", label: "Agronomie", icon: "fa-solid fa-seedling" },
    { id: "zoo", label: "Zootechnie", icon: "fa-solid fa-cow" },
    { id: "sylvi", label: "Sylviculture", icon: "fa-solid fa-tree" },
    { id: "nutri", label: "Nutrition", icon: "fa-solid fa-apple-whole" },
    { id: "eco-rurale", label: "Économie rurale", icon: "fa-solid fa-coins" },
    { id: "env-fsa", label: "Environnement", icon: "fa-solid fa-leaf" },
  ],
  ENEAM: [
    { id: "stat-eneam", label: "Statistique", icon: "fa-solid fa-chart-column" },
    { id: "planif", label: "Planification", icon: "fa-solid fa-calendar-check" },
    { id: "mgmt", label: "Management", icon: "fa-solid fa-briefcase" },
    { id: "info-gestion", label: "Informatique de gestion", icon: "fa-solid fa-database" },
    { id: "compta-eneam", label: "Comptabilité", icon: "fa-solid fa-book" },
    { id: "developpement", label: "Développement", icon: "fa-solid fa-heart" },
  ],
  FLLAC: [
    { id: "grammaire", label: "Grammaire & linguistique", icon: "fa-solid fa-language" },
    { id: "litterature", label: "Littérature", icon: "fa-solid fa-book-open" },
    { id: "civilisation", label: "Civilisation & culture", icon: "fa-solid fa-landmark" },
    { id: "traduction", label: "Traduction", icon: "fa-solid fa-font" },
    { id: "redaction", label: "Rédaction & expression", icon: "fa-solid fa-pen-nib" },
    { id: "oral", label: "Expression orale", icon: "fa-solid fa-microphone" },
  ],
  FASHS: [
    { id: "histoire", label: "Histoire", icon: "fa-solid fa-book-open" },
    { id: "geo", label: "Géographie", icon: "fa-solid fa-earth-africa" },
    { id: "socio", label: "Sociologie & anthropologie", icon: "fa-solid fa-users" },
    { id: "psycho", label: "Psychologie", icon: "fa-solid fa-brain" },
    { id: "philo", label: "Philosophie", icon: "fa-solid fa-lightbulb" },
    { id: "archeo", label: "Archéologie", icon: "fa-solid fa-compass" },
  ],
  INJEPS: [
    { id: "eps", label: "Éducation physique et sportive", icon: "fa-solid fa-person-running" },
    { id: "entrainement", label: "Entraînement sportif", icon: "fa-solid fa-dumbbell" },
    { id: "andragogie", label: "Andragogie", icon: "fa-solid fa-chalkboard-user" },
    { id: "dev-co", label: "Développement communautaire", icon: "fa-solid fa-users" },
    { id: "recreo", label: "Récréologie", icon: "fa-solid fa-gamepad" },
    { id: "staps", label: "STAPS", icon: "fa-solid fa-medal" },
  ],
};

const GOALS = [
  { id: "composition", label: "Préparer une composition", icon: "fa-solid fa-graduation-cap" },
  { id: "revision", label: "Réviser mes cours", icon: "fa-solid fa-book-reader" },
  { id: "results", label: "Améliorer mes résultats", icon: "fa-solid fa-chart-line" },
];

const LEVELS = ["L1", "L2", "L3", "M1", "M2"] as const;

const titleStyle = {
  fontFamily: "var(--serif, Georgia, serif)",
  fontWeight: 400,
  letterSpacing: "-0.02em",
  lineHeight: 1.2,
  color: "var(--text-1)",
  marginBottom: 8,
} as const;

/**
 * Onboarding post-inscription, adapté à la faculté, au département et à la
 * filière déclarés.
 *
 * Les options viennent du catalogue académique officiel
 * (`services/mocks/fixtures/catalogue.ts`) : départements de la faculté,
 * filières rattachées au département ou publiées au niveau de la faculté, et
 * matières connues du département quand la maquette est collectée. Quand une
 * maquette n'est pas encore connue, l'étape « matières » propose des centres
 * d'intérêt libres par faculté — rien n'est inventé comme intitulé officiel.
 *
 * À la fin, le parcours est enregistré dans le profil du compte (faculté,
 * département, filière, niveau, matières enseignées) et les préférences
 * complètes (centres d'intérêt, objectif) sont gardées sur cet appareil.
 * En production, elles seront envoyées à `PATCH /api/me/profile`.
 */
export function OnboardingFlow() {
  const { user, status, setUser } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  // L'onboarding suit l'inscription : sans session, retour à la connexion.
  useEffect(() => {
    if (status === "anonymous") router.replace(`/auth?next=${encodeURIComponent("/onboarding")}`);
  }, [status, router]);

  const isTeacher = user?.role === "teacher";
  const totalSteps = isTeacher ? 3 : 4;
  const [step, setStep] = useState(1);
  const [faculty, setFaculty] = useState<FacultyCode>(user?.faculty ?? "FLLAC");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [filiere, setFiliere] = useState(user?.filiere ?? "");
  const [level, setLevel] = useState<string>(user?.studyLevel ?? "L1");
  const [subjects, setSubjects] = useState<string[]>(
    user?.role === "teacher" ? user?.subjects ?? [] : [],
  );
  const [teacherSubjectText, setTeacherSubjectText] = useState((user?.subjects ?? []).join(", "));
  const [goal, setGoal] = useState("revision");
  const [saving, setSaving] = useState(false);

  // La session peut arriver après le premier rendu (rechargement direct de
  // /onboarding) : on resynchronise une seule fois les valeurs du compte.
  const syncedRef = useRef(false);
  useEffect(() => {
    if (!user || syncedRef.current) return;
    syncedRef.current = true;
    setFaculty(user.faculty);
    setDepartment(user.department ?? "");
    setFiliere(user.filiere ?? "");
    setLevel(user.studyLevel ?? "L1");
    if (user.role === "teacher") {
      setSubjects(user.subjects ?? []);
      setTeacherSubjectText((user.subjects ?? []).join(", "));
    }
  }, [user]);

  // Catalogue officiel de la faculté choisie.
  const catalogue = facultyCatalogue(faculty);
  const deptOptions = useMemo(() => {
    const fromCatalogue = catalogue?.departments.map((dept) => dept.name) ?? [];
    const base = fromCatalogue.length > 0 ? fromCatalogue : [...(DEPARTMENTS_BY_FACULTY[faculty] ?? [])];
    // Le département libre saisi à l'inscription reste sélectionnable.
    return department && !base.includes(department) ? [department, ...base] : base;
  }, [catalogue, department, faculty]);
  const deptCatalogue = catalogue?.departments.find((dept) => dept.name === department);
  const filiereOptions = deptCatalogue?.filieres ?? catalogue?.filieres ?? [];
  const catalogueSubjects = deptCatalogue?.subjects ?? [];
  const hasCatalogueSubjects = catalogueSubjects.length > 0;
  const genericInterests = GENERIC_INTERESTS[faculty];

  const progress = useMemo(() => Math.round((step / totalSteps) * 100), [step, totalSteps]);

  const toggleSubject = (id: string) =>
    setSubjects((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const changeFaculty = (next: FacultyCode) => {
    setFaculty(next);
    setDepartment("");
    setFiliere("");
    setSubjects([]);
    setTeacherSubjectText("");
  };

  const teacherSubjectList = useMemo(
    () =>
      hasCatalogueSubjects
        ? subjects
        : teacherSubjectText.split(",").map((item) => item.trim()).filter(Boolean),
    [hasCatalogueSubjects, subjects, teacherSubjectText],
  );

  const finish = async () => {
    setSaving(true);
    try {
      const input: ProfileUpdateInput = { faculty };
      const dept = department.trim();
      if (dept) input.department = dept;
      if (filiere.trim()) input.filiere = filiere.trim();
      if (isTeacher) {
        input.subjects = teacherSubjectList;
      } else {
        input.studyLevel = level;
      }
      const updated = await authService.updateProfile(input);
      setUser(updated);
      demoStore.write("onboarding", {
        faculty,
        department: dept,
        filiere: filiere.trim(),
        level: isTeacher ? null : level,
        subjects: isTeacher ? teacherSubjectList : subjects,
        goal: isTeacher ? null : goal,
        completedAt: new Date().toISOString(),
      });
      toast("Profil enregistré sur cet appareil.", "success");
      router.push("/dashboard");
    } catch {
      toast("Enregistrement impossible pour l'instant.", "danger");
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (step < totalSteps) {
      setStep(step + 1);
      return;
    }
    void finish();
  };

  const heading = (size: string) => ({ ...titleStyle, fontSize: `clamp(${size})` });

  return (
    <div style={{ maxWidth: 620, width: "100%", margin: "clamp(28px, 6vh, 64px) auto", padding: "0 20px" }}>
      <div
        style={{
          background: "var(--bg)",
          border: "1px solid var(--border)",
          borderRadius: 3,
          padding: "clamp(24px, 3vw, 40px)",
        }}
      >
        <div className="progress-bar" style={{ display: "flex", gap: 8, marginBottom: 24 }} aria-hidden="true">
          {Array.from({ length: totalSteps }).map((_, index) => (
            <span
              key={index}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                background: index < step ? "var(--brand-1)" : "var(--border)",
                transition: "background 0.3s ease",
              }}
            />
          ))}
        </div>
        <p style={{ fontFamily: "var(--mono, ui-monospace, monospace)", fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--text-2)", marginBottom: 10 }}>
          Étape {step} sur {totalSteps} — {progress}%
        </p>

        {step === 1 ? (
          <div>
            <h1 style={heading("1.5rem, 2.4vw, 1.9rem")}>
              Bienvenue {user?.prenom ?? ""} sur Campusly
            </h1>
            <p style={{ fontSize: "1rem", color: "var(--text-2)", lineHeight: 1.6, marginBottom: 12 }}>
              Votre espace pour apprendre, réviser et suivre votre progression. Configurons ensemble votre
              environnement selon votre faculté, votre département et votre filière — ces réglages sont
              enregistrés sur votre compte, sur cet appareil.
            </p>
            {user?.faculty || user?.department ? (
              <p style={{ fontSize: "0.88rem", color: "var(--text-1)", fontWeight: 700 }}>
                Inscrit en {user?.faculty ?? "—"}
                {user?.department ? ` · ${user.department}` : ""}
              </p>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div>
            <h1 style={heading("1.3rem, 2.1vw, 1.6rem")}>
              {isTeacher ? "Votre rattachement" : "Choisissez votre parcours"}
            </h1>
            <p style={{ fontSize: "0.95rem", color: "var(--text-2)", marginBottom: 20 }}>
              Ces informations pré-remplissent vos filtres d&apos;épreuves et de classrooms.
            </p>

            <div className="form-group">
              <label className="form-label" htmlFor="onbFaculty">
                Faculté / institut
              </label>
              <select
                id="onbFaculty"
                className="form-select"
                value={faculty}
                onChange={(event) => changeFaculty(event.target.value as FacultyCode)}
              >
                {FACULTIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="onbDepartment">
                {isTeacher ? "Département d'enseignement" : "Département"}
              </label>
              <select
                id="onbDepartment"
                className="form-select"
                value={department}
                onChange={(event) => {
                  setDepartment(event.target.value);
                  setFiliere("");
                  setSubjects([]);
                }}
              >
                <option value="">Choisir un département…</option>
                {deptOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="onbFiliere">
                Filière
              </label>
              {filiereOptions.length > 0 ? (
                <select id="onbFiliere" className="form-select" value={filiere} onChange={(event) => setFiliere(event.target.value)}>
                  <option value="">Choisir une filière… (optionnel)</option>
                  {filiereOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="onbFiliere"
                  className="form-input"
                  value={filiere}
                  onChange={(event) => setFiliere(event.target.value)}
                  placeholder="Votre filière (texte libre)"
                />
              )}
              {filiereOptions.length > 0 ? (
                <p style={{ fontSize: "0.78rem", color: "var(--text-2)", marginTop: 6 }}>
                  Filières publiées par l&apos;UAC pour {deptCatalogue?.filieres?.length ? `le département ${deptCatalogue.name}` : "cette faculté"}.
                </p>
              ) : null}
            </div>

            {!isTeacher ? (
              <div className="form-group">
                <label className="form-label" htmlFor="onbLevel">
                  Niveau
                </label>
                <select id="onbLevel" className="form-select" value={level} onChange={(event) => setLevel(event.target.value)}>
                  {LEVELS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div>
            <h1 style={heading("1.3rem, 2.1vw, 1.6rem")}>
              {isTeacher ? "Vos matières enseignées" : "Vos matières"}
            </h1>
            {hasCatalogueSubjects ? (
              <>
                <p style={{ fontSize: "0.95rem", color: "var(--text-2)", marginBottom: 20 }}>
                  Matières de {department || "votre département"} d&apos;après la maquette officielle du catalogue :
                  sélectionnez {isTeacher ? "celles que vous enseignez" : "celles à réviser en priorité"}.
                </p>
                <div
                  style={{
                    display: "grid",
                    gap: 4,
                    maxHeight: 320,
                    overflowY: "auto",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--r-lg)",
                    padding: 12,
                  }}
                >
                  {catalogueSubjects.map((subject) => {
                    const id = subject.title;
                    const selected = subjects.includes(id);
                    return (
                      <label
                        key={`${subject.level}-${subject.semester}-${id}`}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 10,
                          padding: "8px 10px",
                          borderRadius: "var(--r-md)",
                          background: selected ? "rgba(19,45,70,0.06)" : "transparent",
                          cursor: "pointer",
                          fontSize: "0.88rem",
                          color: "var(--text-1)",
                          fontWeight: selected ? 700 : 500,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSubject(id)}
                          style={{ marginTop: 2 }}
                        />
                        <span>
                          {subject.title}
                          <span style={{ display: "block", fontSize: "0.72rem", color: "var(--text-2)", fontWeight: 500 }}>
                            {subject.level} · Semestre {subject.semester.replace("S", "")}
                            {subject.ueCode ? ` · UE ${subject.ueCode}` : ""}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </>
            ) : isTeacher ? (
              <>
                <p style={{ fontSize: "0.95rem", color: "var(--text-2)", marginBottom: 20 }}>
                  La maquette de {department || "votre département"} n&apos;est pas encore collectée : indiquez vos
                  matières enseignées, séparées par des virgules.
                </p>
                <div className="form-group">
                  <label className="form-label" htmlFor="onbTeacherSubjects">
                    Matières enseignées
                  </label>
                  <input
                    id="onbTeacherSubjects"
                    className="form-input"
                    value={teacherSubjectText}
                    onChange={(event) => setTeacherSubjectText(event.target.value)}
                    placeholder="Ex : Algorithmique, Structures de données"
                  />
                </div>
              </>
            ) : (
              <>
                <p style={{ fontSize: "0.95rem", color: "var(--text-2)", marginBottom: 20 }}>
                  La maquette de {department || "votre département"} n&apos;est pas encore collectée : choisissez vos
                  centres d&apos;intérêt dans {faculty} pour prioriser vos révisions.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
                  {genericInterests.map((subject) => {
                    const selected = subjects.includes(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleSubject(subject.id)}
                        style={{
                          padding: 16,
                          border: `2px solid ${selected ? "var(--brand-1)" : "var(--border)"}`,
                          background: selected ? "rgba(19,45,70,0.06)" : "transparent",
                          borderRadius: "var(--r-lg)",
                          cursor: "pointer",
                          textAlign: "center",
                          color: selected ? "var(--brand-1)" : "var(--text-1)",
                          fontWeight: selected ? 800 : 600,
                        }}
                      >
                        <div style={{ fontSize: "1.3rem", marginBottom: 6 }} aria-hidden="true">
                          <i className={subject.icon} />
                        </div>
                        {subject.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : null}

        {step === totalSteps && !isTeacher ? (
          <div>
            <h1 style={heading("1.3rem, 2.1vw, 1.6rem")}>
              Votre objectif
            </h1>
            <p style={{ fontSize: "0.95rem", color: "var(--text-2)", marginBottom: 20 }}>
              Que souhaitez-vous accomplir principalement sur Campusly ?
            </p>
            <div role="radiogroup" aria-label="Objectif principal" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {GOALS.map((item) => {
                const selected = goal === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setGoal(item.id)}
                    style={{
                      padding: 16,
                      border: `2px solid ${selected ? "var(--brand-1)" : "var(--border)"}`,
                      background: selected ? "rgba(19,45,70,0.06)" : "transparent",
                      borderRadius: "var(--r-lg)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      textAlign: "left",
                      color: "var(--text-1)",
                      fontWeight: 600,
                    }}
                  >
                    <i className={item.icon} style={{ color: "var(--brand-1)", fontSize: "1.3rem" }} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="row-between" style={{ marginTop: 28 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => (step === 1 ? router.push("/dashboard") : setStep(step - 1))}
          >
            {step === 1 ? "Passer" : "Retour"}
          </button>
          <button type="button" className="btn btn-primary" onClick={next} disabled={saving}>
            {step === totalSteps ? (saving ? "Enregistrement…" : "Terminer") : "Continuer"} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p style={{ textAlign: "center", marginTop: 18, fontSize: "0.76rem", color: "var(--text-2)" }}>
        Enregistrées sur cet appareil — aucune préférence n&apos;est envoyée à un serveur.
      </p>
    </div>
  );
}
