"use client";

import Link from "next/link";
import { useAsync } from "@/hooks/useAsync";
import { userService } from "@/services/userService";
import { compositionService } from "@/services/compositionService";
import { useSession } from "@/features/auth/SessionProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/Progress";
import { Badge } from "@/components/ui/Badge";
import { ErrorState, LoadingGrid, EmptyState } from "@/components/ui/States";
import { formatRelativeFr } from "@/services/mocks/store";

/**
 * Centre de pilotage enseignant.
 * Les compteurs proviennent des classes réellement créées dans l'espace :
 * aucun chiffre n'est inventé quand il n'y a encore rien à suivre.
 */
export function TeacherOverview() {
  const { user, status: sessionStatus } = useSession();
  const { toast } = useToast();
  const { data, status, error, reload } = useAsync(() => userService.getTeacherDashboard(), []);

  const handleReview = async (id: string, decision: "validated" | "auto_graded") => {
    try {
      await compositionService.reviewCopy(id, decision);
      toast(
        decision === "validated"
          ? "Copie validée."
          : "Copie non validée : la correction automatique est conservée.",
        "success",
      );
      reload();
    } catch {
      toast("Impossible de mettre à jour cette copie.", "danger");
    }
  };

  if (status === "loading" || status === "idle") {
    return (
      <div>
        <PageHeader title="Espace enseignant" subtitle="Chargement du centre de pilotage…" />
        <LoadingGrid count={4} />
      </div>
    );
  }

  // Garde d'accès : l'espace enseignant n'est pas un simple lien masqué dans
  // le menu — la page se protège elle-même (rôle + statut vérifié).
  if (sessionStatus === "loading") {
    return (
      <div>
        <PageHeader title="Espace enseignant" subtitle="Chargement du centre de pilotage…" />
        <LoadingGrid count={4} />
      </div>
    );
  }

  if (user?.role !== "teacher") {
    return (
      <div className="stack" style={{ gap: 24 }}>
        <PageHeader title="Espace enseignant" subtitle="Cet espace est réservé aux enseignants." />
        <Card>
          <CardHeader title="Accès réservé aux enseignants vérifiés" icon="fa-solid fa-lock" />
          <p style={{ fontSize: "0.88rem", color: "var(--text-2)", lineHeight: 1.6 }}>
            Votre compte étudiant ne donne pas accès aux classes, compositions et copies des enseignants.
            Si vous enseignez à l&apos;UAC, demandez l&apos;activation depuis votre profil.
          </p>
          <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            <Link href="/dashboard/profil" className="btn btn-primary btn-sm">
              <i className="fa-solid fa-user-gear" aria-hidden="true" /> Demander l&apos;activation enseignant
            </Link>
            <Link href="/dashboard" className="btn btn-outline btn-sm">Retour à mon espace</Link>
          </div>
        </Card>
      </div>
    );
  }

  if (user.teacherStatus === "pending") {
    return (
      <div className="stack" style={{ gap: 24 }}>
        <PageHeader title="Espace enseignant" subtitle="Votre demande est en cours de validation." />
        <Card>
          <CardHeader title="Compte enseignant en attente" icon="fa-solid fa-user-clock" />
          <p style={{ fontSize: "0.88rem", color: "var(--text-2)", lineHeight: 1.6 }}>
            Votre demande d&apos;activation est enregistrée localement et attend la validation du secrétariat
            académique. En attendant, aucun espace enseignant n&apos;est ouvert pour ce compte : vos classes
            et compositions seront accessibles dès la validation.
          </p>
          <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            <Link href="/dashboard/profil" className="btn btn-outline btn-sm">Voir le statut dans mon profil</Link>
            <Link href="/dashboard" className="btn btn-outline btn-sm">Retour à mon espace</Link>
          </div>
        </Card>
      </div>
    );
  }

  if (status === "error" || !data) {
    return <ErrorState message={error ?? "Espace enseignant indisponible."} onRetry={reload} />;
  }

  const hasClasses = data.totals.activeClassrooms > 0 || data.totals.students > 0;

  return (
    <div className="stack" style={{ gap: 24 }}>
      <PageHeader
        title={`Bonjour ${data.user.prenom}`}
        subtitle="Vos classes, vos évaluations et les copies à valider."
        actions={
          <>
            <Badge tone="accent" icon="fa-solid fa-person-chalkboard">
              Enseignant
            </Badge>
            <Link href="/dashboard/classrooms" className="btn btn-primary btn-sm">
              <i className="fa-solid fa-plus" aria-hidden="true" /> Créer un amphi
            </Link>
          </>
        }
      />

      {hasClasses ? (
        <div className="stats-grid" style={{ marginBottom: 0 }}>
          <StatCard label="Apprenants suivis" value={data.totals.students} icon="fa-solid fa-users" tone="blue" />
          <StatCard label="Classrooms actives" value={data.totals.activeClassrooms} icon="fa-solid fa-chalkboard-user" tone="green" />
          <StatCard label="Compositions ouvertes" value={data.totals.compositionsLive} icon="fa-solid fa-stopwatch" tone="orange" />
          <StatCard label="Copies à valider" value={data.totals.pendingReviews} icon="fa-solid fa-file-circle-check" tone="purple" />
        </div>
      ) : (
        <Card>
          <CardHeader
            title="Aucune classe pour l'instant"
            subtitle="Créez un amphi pour rassembler vos étudiants et suivre leurs rendus."
            icon="fa-solid fa-chalkboard"
          />
          <ul className="dashboard-onboarding">
            <li>
              <span aria-hidden="true">01</span> Créez la classe et choisissez la matière enseignée.
            </li>
            <li>
              <span aria-hidden="true">02</span> Transmettez le code de l&apos;amphi à vos étudiants.
            </li>
            <li>
              <span aria-hidden="true">03</span> Déposez un support ou programmez une évaluation.
            </li>
          </ul>
          <div className="row" style={{ gap: 10, marginTop: 18, flexWrap: "wrap" }}>
            <Link href="/dashboard/classrooms" className="btn btn-primary btn-sm">
              Créer un amphi
            </Link>
          </div>
        </Card>
      )}

      <div className="grid-2">
        <div className="stack" style={{ gap: 20 }}>
          <Card>
            <CardHeader title="Alertes pédagogiques" subtitle="Signalements issus de vos classes" icon="fa-solid fa-triangle-exclamation" />
            {data.alerts.length === 0 ? (
              <EmptyState title="Aucune alerte" description="Vos classes ne présentent pas de signalement." />
            ) : (
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {data.alerts.map((alert) => (
                  <li
                    key={alert.id}
                    style={{
                      padding: 12,
                      borderRadius: "var(--r-md)",
                      border: "1px solid var(--border)",
                      background:
                        alert.tone === "warning"
                          ? "rgba(253,133,23,0.08)"
                          : alert.tone === "danger"
                            ? "rgba(239,68,68,0.08)"
                            : "var(--surface)",
                    }}
                  >
                    <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "var(--text-1)" }}>{alert.title}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-2)", marginTop: 2 }}>{alert.message}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Mes classes" icon="fa-solid fa-chalkboard" action={<Link href="/dashboard/classrooms" className="link-primary" style={{ fontSize: "0.8rem" }}>Gérer</Link>} />
            {/* Aucune classe créée : afficher un tableau à en-têtes vides
                laissait une grille fantôme sous « Aucune classe pour l'instant ». */}
            {data.classes.length === 0 ? (
              <EmptyState
                title="Pas encore de classe"
                description="Vos amphis apparaîtront ici avec leur effectif, leur moyenne et les rendus en attente."
              />
            ) : (
            <div className="table-wrap">
              <table className="data-table">
                <caption className="sr-only" style={{ position: "absolute", left: -9999 }}>
                  Classes, effectifs, moyennes et rendus en attente
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Classe</th>
                    <th scope="col">Effectif</th>
                    <th scope="col">Moyenne</th>
                    <th scope="col">Rendus en attente</th>
                  </tr>
                </thead>
                <tbody>
                  {data.classes.map((entry) => (
                    <tr key={entry.classroom.id}>
                      <td>
                        <Link href={`/dashboard/classrooms/${entry.classroom.id}`} style={{ color: "var(--brand-1)", fontWeight: 700 }}>
                          {entry.classroom.name}
                        </Link>
                        <div style={{ fontSize: "0.72rem", color: "var(--text-2)" }}>Code {entry.classroom.code}</div>
                      </td>
                      <td>{entry.classroom.studentsCount}</td>
                      <td>{entry.average === null ? "—" : `${entry.average.toFixed(1)}/20`}</td>
                      <td>{entry.pendingSubmissions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </Card>
        </div>

        <div className="stack" style={{ gap: 20 }}>
          <Card>
            <CardHeader title="Dernières copies" icon="fa-solid fa-file-invoice" />
            {data.recentCopies.length === 0 ? (
              <EmptyState title="Aucune copie" description="Les copies soumises apparaîtront ici." />
            ) : (
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {data.recentCopies.map((copy) => (
                  <li key={copy.id} className="history-row">
                    <div style={{ flex: 1 }}>
                      <div className="history-row-title">{copy.studentName}</div>
                      <div style={{ fontSize: "0.74rem", color: "var(--text-2)" }}>{copy.compositionTitle}</div>
                    </div>
                    <Badge tone={copy.scoreOn20 >= 10 ? "success" : "danger"}>{copy.scoreOn20}/20</Badge>
                    {copy.validation === "pending_review" ? (
                      <span className="row" style={{ gap: 6 }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleReview(copy.id, "validated")}>Valider</button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleReview(copy.id, "auto_graded")}>Non valider</button>
                      </span>
                    ) : copy.validation === "validated" ? (
                      <Badge tone="success" icon="fa-solid fa-circle-check">Validée</Badge>
                    ) : null}
                    <span className="history-row-date">{formatRelativeFr(copy.submittedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Actions rapides" icon="fa-solid fa-bolt" />
            <div className="stack" style={{ gap: 10 }}>
              <Link href="/dashboard/compositions" className="btn btn-outline" style={{ justifyContent: "flex-start" }}>
                <i className="fa-solid fa-file-signature" aria-hidden="true" /> Préparer une composition
              </Link>
              <Link href="/dashboard/revision" className="btn btn-outline" style={{ justifyContent: "flex-start" }}>
                <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" /> Générer un quiz
              </Link>
              <Link href="/dashboard/forum" className="btn btn-outline" style={{ justifyContent: "flex-start" }}>
                <i className="fa-solid fa-comments" aria-hidden="true" /> Répondre au forum
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
