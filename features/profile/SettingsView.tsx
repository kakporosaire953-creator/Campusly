"use client";

import { useEffect, useState } from "react";
import type { NotificationPreferences } from "@/types";
import { notificationService } from "@/services/notificationService";
import { useSession } from "@/features/auth/SessionProvider";
import { authService } from "@/services/authService";
import { ApiError } from "@/services/api/client";
import { localStore } from "@/services/localStore";
import { classroomService } from "@/services/classroomService";
import { examService } from "@/services/examService";
import { quizService } from "@/services/quizService";
import { normalizeBeninPhone, whatsAppOptInUrl } from "@/services/retentionService";
import { useAsync } from "@/hooks/useAsync";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingGrid, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";

const PREFERENCE_LABELS: Array<{ key: keyof NotificationPreferences; label: string; description: string }> = [
  { key: "email", label: "Notifications par e-mail", description: "Résumés hebdomadaires et alertes de compte." },
  { key: "push", label: "Notifications push", description: "Rappels de composition sur l'appareil." },
  { key: "compositionReminders", label: "Rappels de composition", description: "24 h et 1 h avant l'ouverture." },
  { key: "forumReplies", label: "Réponses au forum", description: "Quand quelqu'un répond à vos sujets." },
  { key: "creditsAlerts", label: "Alertes de crédits", description: "Solde faible et fins d'abonnement." },
];

export function SettingsView() {
  const preferences = useAsync(() => notificationService.preferences(), []);
  const { toast } = useToast();
  const { logout, user, setUser } = useSession();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [waPhone, setWaPhone] = useState("");
  const [waNewExams, setWaNewExams] = useState(true);
  const [waRevision, setWaRevision] = useState(true);
  const [waExam, setWaExam] = useState(true);
  const [waError, setWaError] = useState("");
  const [waSaving, setWaSaving] = useState(false);

  const userId = user?.id;
  useEffect(() => {
    const prefs = user?.whatsappAlerts;
    if (!prefs) return;
    setWaPhone(prefs.phone);
    setWaNewExams(prefs.newExams);
    setWaRevision(prefs.revisionReminders);
    setWaExam(prefs.examReminders);
    // Seule l'identité du compte compte : recharger ses préférences enregistrées.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "var(--r-md)",
    border: "1px solid var(--border)",
    background: "var(--surface-2)",
    color: "var(--text-1)",
    boxSizing: "border-box" as const,
  };

  const toggle = async (key: keyof NotificationPreferences) => {
    if (!preferences.data) return;
    setSavingKey(key);
    try {
      const next = await notificationService.updatePreferences({ [key]: !preferences.data[key] });
      preferences.setData(next);
      toast("Préférence enregistrée sur cet appareil.", "info");
    } finally {
      setSavingKey(null);
    }
  };

  const saveWhatsApp = async () => {
    if (!user) return;
    const phone = normalizeBeninPhone(waPhone);
    if (!phone) {
      setWaError("Numéro invalide : format béninois attendu, par exemple +229 97 00 00 00.");
      return;
    }
    setWaError("");
    setWaSaving(true);
    try {
      const updated = await authService.updateProfile({
        whatsappAlerts: {
          phone,
          newExams: waNewExams,
          revisionReminders: waRevision,
          examReminders: waExam,
          activatedAt: new Date().toISOString(),
        },
      });
      setUser(updated);
      toast("Alertes WhatsApp enregistrées sur cet appareil.", "success");
    } catch {
      setWaError("Enregistrement impossible pour le moment.");
    } finally {
      setWaSaving(false);
    }
  };

  const submitPassword = async () => {
    setPwError("");
    if (newPassword !== confirmPassword) {
      setPwError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setPwSaving(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Mot de passe mis à jour sur cet appareil.", "success");
    } catch (cause) {
      setPwError(cause instanceof ApiError ? cause.message : "Changement impossible.");
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHeader
        title="Paramètres"
        subtitle="Notifications, accessibilité et réinitialisation de l'espace local."
      />

      <Card>
        <CardHeader title="Notifications" subtitle="Préférences locales, aucun envoi réel" icon="fa-regular fa-bell" />
        {preferences.status === "loading" || preferences.status === "idle" ? <LoadingGrid count={1} /> : null}
        {preferences.status === "error" ? (
          <ErrorState message={preferences.error ?? "Préférences indisponibles."} onRetry={preferences.reload} />
        ) : null}
        {preferences.data ? (
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
            {PREFERENCE_LABELS.map((item) => {
              const checked = preferences.data![item.key];
              return (
                <li key={item.key} className="row-between" style={{ gap: 16, alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "var(--text-1)" }}>{item.label}</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-2)" }}>{item.description}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={item.label}
                    disabled={savingKey === item.key}
                    onClick={() => toggle(item.key)}
                    style={{
                      width: 46,
                      height: 26,
                      borderRadius: 999,
                      border: "1px solid var(--border)",
                      background: checked ? "var(--brand-1)" : "var(--surface-2)",
                      position: "relative",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: 2,
                        left: checked ? 22 : 2,
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        background: "var(--bg)",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                        transition: "left 0.15s",
                      }}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </Card>

      <Card>
        <CardHeader
          title="Alertes WhatsApp"
          subtitle="Rappels d'études sur ton numéro — activation via WhatsApp"
          icon="fa-solid fa-paper-plane"
        />
        {user ? (
          <div>
            <div className="form-group">
              <label className="form-label" htmlFor="wa-phone">Ton numéro WhatsApp</label>
              <input
                id="wa-phone"
                className="form-input"
                type="tel"
                autoComplete="tel"
                style={inputStyle}
                value={waPhone}
                onChange={(event) => setWaPhone(event.target.value)}
                placeholder="+229 97 00 00 00"
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
              {[
                {
                  label: "Nouvelles épreuves de ma faculté",
                  description: "Quand une épreuve est publiée dans ta faculté.",
                  checked: waNewExams,
                  setChecked: setWaNewExams,
                },
                {
                  label: "Rappel de révision hebdomadaire",
                  description: "Ton objectif de la semaine et le quiz du jour.",
                  checked: waRevision,
                  setChecked: setWaRevision,
                },
                {
                  label: "Rappel J-7 avant mes examens",
                  description: "Sept jours avant chaque date déclarée dans ton plan de révision.",
                  checked: waExam,
                  setChecked: setWaExam,
                },
              ].map((item) => (
                <label key={item.label} style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(event) => item.setChecked(event.target.checked)}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    <span style={{ display: "block", fontSize: "0.86rem", fontWeight: 700, color: "var(--text-1)" }}>
                      {item.label}
                    </span>
                    <span style={{ display: "block", fontSize: "0.76rem", color: "var(--text-2)" }}>
                      {item.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {waError ? (
              <p role="alert" style={{ fontSize: "0.8rem", color: "var(--brand-danger)", margin: "0 0 12px" }}>
                {waError}
              </p>
            ) : null}
            <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
              <Button type="button" variant="primary" size="sm" icon="fa-solid fa-floppy-disk" disabled={waSaving} onClick={saveWhatsApp}>
                Enregistrer
              </Button>
              <a
                className="btn btn-outline btn-sm"
                href={whatsAppOptInUrl({
                  phone: waPhone,
                  faculty: user.faculty,
                  filiere: user.filiere,
                  department: user.department,
                  newExams: waNewExams,
                  revisionReminders: waRevision,
                  examReminders: waExam,
                })}
                target="_blank"
                rel="noreferrer"
              >
                <i className="fa-solid fa-paper-plane" aria-hidden="true" /> Activer sur WhatsApp
              </a>
            </div>
            <p style={{ fontSize: "0.76rem", color: "var(--text-2)", margin: "12px 0 0" }}>
              Enregistre, puis active : WhatsApp s&apos;ouvre avec un message prêt à envoyer à
              Campusly — c&apos;est ton accord explicite. L&apos;envoi automatique des rappels
              arrivera avec le backend ; en attendant, les alertes vivent aussi dans tes
              notifications Campusly.
            </p>
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="Accessibilité" subtitle="Préférences appliquées par le navigateur" icon="fa-universal-access fa-solid" />
        <p style={{ fontSize: "0.82rem", color: "var(--text-2)" }}>
          Campusly respecte la préférence système <code>prefers-reduced-motion</code> : les animations sont
          neutralisées automatiquement. La navigation clavier est complète (lien d&apos;évitement, focus visible,
          fermeture des dialogues par Échap).
        </p>
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <Badge tone="success" icon="fa-solid fa-keyboard">
            Navigation clavier
          </Badge>
          <Badge tone="success" icon="fa-solid fa-eye">
            Contrastes vérifiés
          </Badge>
          <Badge tone="neutral" icon="fa-solid fa-text-height">
            Tailles de texte adaptatives
          </Badge>
        </div>
      </Card>

      <Card>
        <CardHeader title="Données locales" subtitle="Stockage du navigateur (localStorage)" icon="fa-solid fa-database" />
        <p style={{ fontSize: "0.82rem", color: "var(--text-2)", marginBottom: 12 }}>
          Les favoris, quiz, classrooms, compositions et crédits affichés sont conservés uniquement dans ce
          navigateur. Aucune donnée n&apos;est envoyée à un serveur.
        </p>
        <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
          <Button
            variant="outline"
            size="sm"
            icon="fa-solid fa-right-from-bracket"
            onClick={() => {
              void logout();
            }}
          >
            Fermer la session
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon="fa-solid fa-star-half-stroke"
            onClick={() => {
              void examService.favorites().then((items) => toast(`${items.length} favoris enregistrés.`, "info"));
            }}
          >
            Vérifier les favoris
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon="fa-solid fa-layer-group"
            onClick={() => {
              void quizService.attempts().then((items) => toast(`${items.length} tentative(s) de quiz enregistrée(s).`, "info"));
            }}
          >
            Vérifier les tentatives
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon="fa-solid fa-chalkboard"
            onClick={() => {
              toast(`${classroomService.joinedIds().length} classroom(s) rejointe(s).`, "info");
            }}
          >
            Vérifier les classrooms
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Mot de passe" subtitle="Pour la connexion sur cet appareil (compte local)" icon="fa-solid fa-key" />
        <div style={{ display: "grid", gap: 12, maxWidth: 420 }}>
          <label style={{ display: "grid", gap: 6, fontSize: "0.82rem", fontWeight: 700, color: "var(--text-1)" }}>
            Mot de passe actuel
            <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} style={inputStyle} autoComplete="current-password" />
          </label>
          <label style={{ display: "grid", gap: 6, fontSize: "0.82rem", fontWeight: 700, color: "var(--text-1)" }}>
            Nouveau mot de passe (8 caractères minimum)
            <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} style={inputStyle} autoComplete="new-password" />
          </label>
          <label style={{ display: "grid", gap: 6, fontSize: "0.82rem", fontWeight: 700, color: "var(--text-1)" }}>
            Confirmation
            <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} style={inputStyle} autoComplete="new-password" />
          </label>
        </div>
        {pwError ? (
          <p role="alert" style={{ color: "var(--brand-danger)", fontSize: "0.82rem", marginTop: 10 }}>{pwError}</p>
        ) : null}
        <div style={{ marginTop: 14 }}>
          <Button variant="outline" size="sm" icon="fa-solid fa-key" onClick={() => void submitPassword()} disabled={pwSaving}>
            {pwSaving ? "Enregistrement…" : "Changer le mot de passe"}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Zone sensible" subtitle="Actions définitives, sur cet appareil uniquement" icon="fa-solid fa-triangle-exclamation" />
        <p style={{ fontSize: "0.82rem", color: "var(--text-2)", lineHeight: 1.6, marginBottom: 12 }}>
          Supprimer votre compte efface son inscription de cet appareil : la connexion avec cet e-mail ou ce
          matricule ne sera plus possible ici. Effacer toutes les données locales réinitialise favoris, quiz,
          classrooms et compositions enregistrés dans ce navigateur.
        </p>
        <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
          {confirmDelete ? (
            <>
              <Button
                variant="outline"
                size="sm"
                icon="fa-solid fa-trash"
                onClick={async () => {
                  await authService.deleteAccount();
                  await logout();
                }}
              >
                Confirmer la suppression du compte
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                Annuler
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" icon="fa-solid fa-user-xmark" onClick={() => setConfirmDelete(true)}>
              Supprimer mon compte
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon="fa-solid fa-eraser"
            onClick={() => {
              localStore.resetAll();
              void logout();
            }}
          >
            Effacer toutes les données locales
          </Button>
        </div>
      </Card>
    </div>
  );
}
