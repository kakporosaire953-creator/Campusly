"use client";

import { useState } from "react";
import type { Exam } from "@/types";
import { examService } from "@/services/examService";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { ExamWhatsAppShare } from "./WhatsAppShare";

/**
 * Actions de la fiche épreuve : favori (stocké localement) et accès au
 * document. Quand l'épreuve a une URL source (archive PAESE-UAC), le
 * téléchargement passe par `requestDownload` et ouvre le fichier sur le
 * site de la bibliothèque. Sans URL source, le bouton reste désactivé et
 * le motif est affiché : jamais de téléchargement simulé.
 */
export function ExamDetailActions({ exam }: { exam: Exam }) {
  const { toast } = useToast();
  const [favorite, setFavorite] = useState(() => examService.isFavorite(exam.id));

  const toggleFavorite = async () => {
    const result = await examService.toggleFavorite(exam.id);
    setFavorite(result.favorited);
    toast(result.favorited ? "Ajouté à vos favoris." : "Retiré de vos favoris.", "info");
  };

  /**
   * Ouvre le document source (archive PAESE-UAC) via le ticket du service.
   * Sans URL source, `requestDownload` lève BACKEND_UNAVAILABLE : on le
   * signale sans jamais simuler de téléchargement.
   */
  const openDocument = async () => {
    try {
      const ticket = await examService.requestDownload(exam.id);
      window.open(ticket.url, "_blank", "noopener,noreferrer");
    } catch {
      toast("Le document n'est pas encore disponible au téléchargement.", "danger");
    }
  };

  return (
    <div className="exam-detail-actions">
      <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
        {exam.sourceUrl ? (
          <Button variant="primary" icon="fa-solid fa-download" onClick={openDocument}>
            Télécharger le document
          </Button>
        ) : (
          <Button variant="primary" icon="fa-solid fa-download" disabled aria-describedby="document-status">
            Télécharger le document
          </Button>
        )}
        <Button
          variant={favorite ? "accent" : "outline"}
          icon={favorite ? "fa-solid fa-star" : "fa-regular fa-star"}
          onClick={toggleFavorite}
          aria-pressed={favorite}
        >
          {favorite ? "Dans vos favoris" : "Ajouter aux favoris"}
        </Button>
        <ExamWhatsAppShare exam={exam} />
      </div>
      {exam.sourceUrl ? (
        <p id="document-status" className="exam-document-status">
          {exam.sourceUrl.startsWith("/")
            ? "Copie hébergée par Campusly — source : archive PAESE-UAC de la Bibliothèque de l'UAC."
            : "Document hébergé par la Bibliothèque de l'UAC (archive officielle PAESE-UAC) : le téléchargement s'ouvre sur le site de la bibliothèque."}
        </p>
      ) : (
        <p id="document-status" className="exam-document-status">
          Le fichier de cette épreuve n&apos;est pas encore disponible au téléchargement. La fiche
          reste consultable et l&apos;accès sera ouvert dès la mise en ligne des documents.
        </p>
      )}
    </div>
  );
}
