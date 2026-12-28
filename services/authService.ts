/**
 * authService — client du backend d'authentification Campusly
 * --------------------------------------------------------------------------
 * Les comptes vivent sur le serveur (`app/api/auth/*`, logique dans
 * `server/auth.ts`) : inscription, connexion par e-mail ou matricule,
 * session par cookie httpOnly, mot de passe haché côté serveur. Ce service
 * ne fait qu'appeler l'API ; aucune donnée de compte n'est conservée dans
 * le navigateur.
 *
 * Nettoyage de transition : les anciennes clés locales de l'époque
 * « comptes sur l'appareil » (session, registre et leurs mots de passe en
 * clair) sont effacées au premier accès — elles ne servent plus à rien.
 */

import type {
  AuthSession,
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  TeacherActivationInput,
  TeacherStatus,
  UserProfile,
} from "@/types";
import { ApiError, apiClient } from "./api/client";
import { notificationService } from "./notificationService";

const LEGACY_LOCAL_KEYS = [
  "campusly.web.demo.v1.session",
  "campusly.web.demo.v1.accounts",
  "campusly.web.demo.v1.profile",
];

function clearLegacyLocalAuth(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of LEGACY_LOCAL_KEYS) window.localStorage.removeItem(key);
  } catch {
    /* stockage indisponible : rien à nettoyer */
  }
}

interface SessionPayload {
  user: UserProfile | null;
  expiresAt?: string;
}

class AuthService {
  async getSession(): Promise<AuthSession | null> {
    clearLegacyLocalAuth();
    try {
      const data = await apiClient.get<SessionPayload>("/api/auth/session");
      if (!data?.user) return null;
      return {
        user: data.user,
        expiresAt: data.expiresAt ?? new Date(Date.now() + 30 * 86_400_000).toISOString(),
      };
    } catch (error) {
      if (error instanceof ApiError && error.code === "UNAUTHENTICATED") return null;
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthSession> {
    return apiClient.post<AuthSession>("/api/auth/login", input);
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    const session = await apiClient.post<AuthSession>("/api/auth/register", input);
    // Notification de bienvenue locale (le module notifications migrera
    // côté serveur dans une étape suivante).
    await notificationService.createLocal({
      type: "system",
      title: `Bienvenue sur Campusly, ${session.user.prenom} !`,
      message: "Votre compte est prêt : explorez la bibliothèque d'épreuves et vos révisions.",
      href: "/dashboard",
    });
    return session;
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post("/api/auth/logout", {});
    } catch {
      /* déconnexion locale quand même : le cookie sera ignoré sans session */
    }
  }

  async requestTeacherActivation(
    input: TeacherActivationInput,
  ): Promise<{ teacherStatus: TeacherStatus; message: string }> {
    return apiClient.post("/api/auth/teacher-activation", input);
  }

  async updateProfile(input: ProfileUpdateInput): Promise<UserProfile> {
    const data = await apiClient.patch<{ user: UserProfile }>("/api/auth/me", input);
    return data.user;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post("/api/auth/password", { currentPassword, newPassword });
  }

  /**
   * Demande de réinitialisation de mot de passe. La réponse serveur est
   * toujours générique ({ sent: true }) pour ne rien révéler sur
   * l'existence du compte ; le jeton est transmis au titulaire par le
   * secrétariat (voir docs/BACKEND_AUTH.md).
   */
  async requestPasswordReset(identifier: string): Promise<{ sent: true }> {
    return apiClient.post("/api/auth/password-reset", { identifier });
  }

  /** Confirme la réinitialisation avec le jeton reçu et le nouveau mot de passe. */
  async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    await apiClient.post("/api/auth/password-reset/confirm", { token, newPassword });
  }

  async deleteAccount(): Promise<void> {
    await apiClient.delete("/api/auth/account");
  }

  /** Compteurs réels des comptes du serveur (rôle admin requis côté API). */
  async adminCounts(): Promise<{ users: number; learners: number; teachers: number; pendingTeacherRequests: number }> {
    return apiClient.get("/api/auth/admin/counts");
  }
}

export const authService = new AuthService();
