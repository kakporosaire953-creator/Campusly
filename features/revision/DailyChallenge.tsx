"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/features/auth/SessionProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { quizService } from "@/services/quizService";
import {
  dailyChallengeFor,
  hasActivityToday,
  quizBankSubjects,
} from "@/services/retentionService";

/**
 * Quiz du jour : une matière déterministe par date, tournée dans la banque
 * sur les matières de l'onboarding. La série affichée est celle du profil,
 * recalculée après chaque tentative réelle (voir quizService). Aucun
 * classement n'est inventé : il exigera les comptes synchronisés.
 */
export function DailyChallenge() {
  const { user } = useSession();
  const [doneToday, setDoneToday] = useState(false);

  useEffect(() => {
    let cancelled = false;
    quizService
      .attempts()
      .then((attempts) => {
        if (!cancelled) setDoneToday(hasActivityToday(attempts.map((attempt) => attempt.completedAt)));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!user) return null;

  const challenge = dailyChallengeFor(user);
  const streak = user.streakDays;

  return (
    <Card>
      <CardHeader
        title="Quiz du jour"
        subtitle="Un petit entraînement chaque jour sur tes matières"
        icon="fa-solid fa-bolt"
      />
      <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {streak > 0 ? (
          <Badge tone="accent" icon="fa-solid fa-fire">
            Série : {streak} jour{streak > 1 ? "s" : ""}
          </Badge>
        ) : (
          <Badge tone="neutral" icon="fa-solid fa-fire">
            Série : commence aujourd&apos;hui
          </Badge>
        )}
        {doneToday ? (
          <Badge tone="success" icon="fa-solid fa-circle-check">
            Fait aujourd&apos;hui
          </Badge>
        ) : null}
      </div>

      {challenge ? (
        <>
          <p style={{ fontSize: "0.9rem", color: "var(--text-2)", margin: "0 0 14px" }}>
            Matière du jour :{" "}
            <strong style={{ color: "var(--text-1)" }}>{challenge.subject}</strong> —{" "}
            {challenge.questionCount} question{challenge.questionCount > 1 ? "s" : ""} avec correction
            immédiate.
          </p>
          <Link
            href={`/dashboard/revision?subject=${encodeURIComponent(challenge.subject)}`}
            className="btn btn-primary btn-sm"
          >
            <i className="fa-solid fa-play" aria-hidden="true" /> {doneToday ? "Refaire un quiz" : "Commencer"}
          </Link>
        </>
      ) : (
        <>
          <p style={{ fontSize: "0.9rem", color: "var(--text-2)", margin: "0 0 14px" }}>
            La banque de quiz couvre pour l&apos;instant : {quizBankSubjects().join(", ")}. Elle
            s&apos;étend filière par filière avec les enseignants contributeurs — en attendant, le
            parcours guidé reste ouvert à toutes les matières de la banque.
          </p>
          <Link href="/dashboard/revision" className="btn btn-outline btn-sm">
            <i className="fa-solid fa-layer-group" aria-hidden="true" /> Voir les entraînements
          </Link>
        </>
      )}
    </Card>
  );
}
