"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/features/auth/SessionProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/ToastProvider";
import {
  addPlannedExam,
  buildRevisionDigest,
  countdownLabel,
  daysUntil,
  formatPlannedDateFr,
  listPlannedExams,
  quizBankSubjects,
  removePlannedExam,
  weeklyFocus,
  type PlannedExam,
} from "@/services/retentionService";

/**
 * Plan personnel de révision : l'étudiant déclare ses propres dates
 * d'examens (aucune date officielle n'est inventée), avec compte à rebours
 * et objectif de la semaine branché sur ses matières d'onboarding.
 */
export function StudyPlan() {
  const { user } = useSession();
  const { toast } = useToast();
  const [planned, setPlanned] = useState<PlannedExam[]>([]);
  const [subject, setSubject] = useState("");
  const [dateISO, setDateISO] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setPlanned(listPlannedExams(user.id));
    setSubject((current) => current || user.subjects?.[0] || "");
  }, [user]);

  const focus = useMemo(() => (user ? weeklyFocus(user, planned) : []), [user, planned]);
  const subjectSuggestions = useMemo(() => {
    const fromProfile = user?.subjects ?? [];
    return Array.from(new Set([...fromProfile, ...quizBankSubjects()]));
  }, [user]);

  if (!user) return null;

  const submit = () => {
    setError("");
    try {
      addPlannedExam(user.id, subject, dateISO);
      setPlanned(listPlannedExams(user.id));
      setDateISO("");
      toast("Examen ajouté à ton plan.", "success");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ajout impossible.");
    }
  };

  const remove = (exam: PlannedExam) => {
    removePlannedExam(user.id, exam.id);
    setPlanned(listPlannedExams(user.id));
    toast(`${exam.subject} retiré de ton plan.`, "info");
  };

  const copyDigest = async () => {
    const text = buildRevisionDigest(user, planned, user.streakDays);
    try {
      await navigator.clipboard.writeText(text);
      toast("Résumé copié : colle-le dans WhatsApp pour te le partager.", "success");
    } catch {
      toast("Copie impossible sur cet appareil.", "danger");
    }
  };

  return (
    <Card>
      <CardHeader
        title="Mon plan de révision"
        subtitle="Tes dates d'examens et ton objectif de la semaine, sur cet appareil"
        icon="fa-regular fa-calendar-check"
      />

      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: "0.9rem", fontWeight: 800, color: "var(--text-1)", margin: "0 0 8px" }}>
          À réviser cette semaine
        </h3>
        {focus.length > 0 ? (
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {focus.map((item, index) => (
              <span key={`${item.subject}-${index}`} className="row" style={{ gap: 6, alignItems: "center" }}>
                <Badge tone={item.dateISO ? "accent" : "brand"}>{item.subject}</Badge>
                {typeof item.daysUntil === "number" ? (
                  <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--accent-text)" }}>
                    {countdownLabel(item.daysUntil)}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: "0.84rem", color: "var(--text-2)", margin: 0 }}>
            Ajoute tes matières à l&apos;onboarding ou déclare une date d&apos;examen ci-dessous pour
            construire ton objectif de la semaine.
          </p>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, alignItems: "end" }}
      >
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="plan-subject">Matière</label>
          <input
            id="plan-subject"
            className="form-input"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            list="plan-subject-suggestions"
            placeholder="Ex : Algorithmique"
          />
          <datalist id="plan-subject-suggestions">
            {subjectSuggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="plan-date">Date de l&apos;examen</label>
          <input
            id="plan-date"
            className="form-input"
            type="date"
            value={dateISO}
            onChange={(event) => setDateISO(event.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" icon="fa-solid fa-plus">
          Ajouter
        </Button>
      </form>
      {error ? (
        <p role="alert" style={{ fontSize: "0.8rem", color: "var(--brand-danger)", margin: "8px 0 0" }}>
          {error}
        </p>
      ) : null}

      {planned.length > 0 ? (
        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 8, margin: "16px 0 0", padding: 0 }}>
          {planned.map((exam) => {
            const days = daysUntil(exam.dateISO);
            return (
              <li key={exam.id} className="row-between" style={{ gap: 12, alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--text-1)" }}>{exam.subject}</div>
                  <div style={{ fontSize: "0.76rem", color: "var(--text-2)" }}>{formatPlannedDateFr(exam.dateISO)}</div>
                </div>
                <div className="row" style={{ gap: 8, alignItems: "center" }}>
                  <Badge tone={days >= 0 && days <= 7 ? "accent" : days === 0 ? "success" : "neutral"}>
                    {countdownLabel(days)}
                  </Badge>
                  <Button type="button" variant="ghost" size="sm" onClick={() => remove(exam)}>
                    Retirer
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p style={{ fontSize: "0.84rem", color: "var(--text-2)", margin: "16px 0 0" }}>
          Aucune date pour le moment. Quand tu connais la date d&apos;un examen, ajoute-la ici : le
          compte à rebours et l&apos;objectif de la semaine suivront automatiquement.
        </p>
      )}

      <div style={{ marginTop: 16 }}>
        <Button type="button" variant="outline" size="sm" icon="fa-solid fa-copy" onClick={copyDigest}>
          Copier mon résumé WhatsApp
        </Button>
        <p style={{ fontSize: "0.74rem", color: "var(--text-3)", margin: "6px 0 0" }}>
          Un texte court à t&apos;envoyer sur WhatsApp : il garde ton plan sous les yeux.
        </p>
      </div>
    </Card>
  );
}
