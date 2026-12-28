"use client";

import { useEffect, useState } from "react";
import type { Exam } from "@/types";

/** Texte du message WhatsApp d'une épreuve (lien vers sa fiche Campusly). */
export function buildExamShareText(
  exam: Pick<Exam, "title" | "faculty" | "level" | "academicYear" | "id">,
  origin: string,
): string {
  return `Campusly — ${exam.title} (${exam.faculty} · ${exam.level} · ${exam.academicYear})\n${origin}/dashboard/epreuves/${exam.id}`;
}

/**
 * Partage WhatsApp d'une épreuve : les étudiants s'échangent déjà les PDF
 * entre camarades ; le bouton envoie le lien vers la fiche plutôt qu'une
 * pièce jointe perdue dans les discussions.
 */
export function ExamWhatsAppShare({ exam, iconOnly = false }: { exam: Exam; iconOnly?: boolean }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const href = `https://wa.me/?text=${encodeURIComponent(buildExamShareText(exam, origin))}`;
  if (iconOnly) {
    return (
      <a
        className="btn btn-ghost btn-sm"
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label="Partager sur WhatsApp"
        title="Partager sur WhatsApp"
      >
        <i className="fa-solid fa-share-nodes" aria-hidden="true" />
      </a>
    );
  }
  return (
    <a className="btn btn-outline" href={href} target="_blank" rel="noreferrer">
      <i className="fa-solid fa-share-nodes" aria-hidden="true" /> WhatsApp
    </a>
  );
}
