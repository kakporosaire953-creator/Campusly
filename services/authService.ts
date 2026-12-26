/**
 * authService — comptes locaux, sans backend (simulation frontend)
 * ---------------------------------------------------------------------------
 * Il n'existe AUCUN compte pré-créé. Les comptes naissent uniquement de
 * l'inscription, sont conservés dans le navigateur de l'utilisateur
 * (localStorage : e-mail/matricule, mot de passe et profil), et la session
 * n'est jamais inventée : sans compte inscrit sur cet appareil, `getSession()`
 * renvoie `null` et l'interface invite à se connecter ou à créer un compte.
 * Toute session héritée des anciens profils de démonstration
 * (`demo-user-*`) est purgée au premier accès.
 *
 * ⚠️ Reste une simulation locale : les mots de passe ne quittent pas
 * l'appareil et ne sont pas protégés comme côté serveur. En production,
 * l'implémentation réelle appellera :
 *   POST /api/auth/login, POST /api/auth/register, GET /api/auth/session,
 *   POST /api/auth/logout (Better Auth + cookies httpOnly).
 * Les autorisations seront ensuite vérifiées à chaque requête côté serveur.
 */

import type {
  AuthServiceContract,
  AuthSession,
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  TeacherActivationInput,
  TeacherStatus,
  UserProfile,
} from "@/types";
import { ApiError } from "./api/client";
import { computeLevel } from "./mocks/fixtures/users";
import { notificationService } from "./notificationService";
import { demoDelay, demoStore, nowIso, uid } from "./mocks/store";

const SESSION_KEY = "session";
const PROFILE_KEY = "profile";
const ACCOUNTS_KEY = "accounts";

/** Compte inscrit sur cet appareil (profil public + mot de passe local). */
interface StoredAccount extends UserProfile {
  password: string;
}

function buildSession(profile: UserProfile): AuthSession {
  return { user: profile, expiresAt: new Date(Date.now() + 86_400_000).toISOString() };
}

function toProfile(account: StoredAccount): UserProfile {
  const { password: _password, ...profile } = account;
  return profile;
}

class AuthService implements AuthServiceContract {
  private accounts(): StoredAccount[] {
    return demoStore.read<StoredAccount[]>(ACCOUNTS_KEY, []);
  }

  private saveAccounts(accounts: StoredAccount[]): void {
    demoStore.write(ACCOUNTS_KEY, accounts);
  }

  private findByIdentifier(identifier: string): StoredAccount | undefined {
    const needle = identifier.trim().toLowerCase();
    return this.accounts().find(
      (account) => account.email.toLowerCase() === needle || account.matricule === identifier.trim(),
    );
  }

  private accountById(id: string): StoredAccount | undefined {
    return this.accounts().find((account) => account.id === id);
  }

  /** Écrit le compte (mot de passe conservé) puis la session publique. */
  private persist(account: StoredAccount): AuthSession {
    this.saveAccounts([
      ...this.accounts().filter((item) => item.id !== account.id),
      account,
    ]);
    const session = buildSession(toProfile(account));
    demoStore.write(SESSION_KEY, session);
    demoStore.remove(PROFILE_KEY);
    return session;
  }

  private purgeSession(): void {
    demoStore.remove(SESSION_KEY);
    demoStore.remove(PROFILE_KEY);
  }

  /**
   * Session stockée, relue depuis le registre de comptes.
   * Aucun compte inscrit = aucune session : rien n'est créé automatiquement.
   */
  private currentSession(): AuthSession | null {
    const stored = demoStore.read<AuthSession | null>(SESSION_KEY, null);
    if (!stored?.user?.id) return null;
    // Ancienne session des profils de démonstration : on la purge.
    if (stored.user.id.startsWith("demo-user-")) {
      this.purgeSession();
      return null;
    }
    if (stored.expiresAt && Date.now() > Date.parse(stored.expiresAt)) {
      this.purgeSession();
      return null;
    }
    const account = this.accountById(stored.user.id);
    if (!account) {
      this.purgeSession();
      return null;
    }
    return { user: toProfile(account), expiresAt: stored.expiresAt };
  }

  async getSession(): Promise<AuthSession | null> {
    await demoDelay(60);
    return this.currentSession();
  }

  async login(input: LoginInput): Promise<AuthSession> {
    await demoDelay(320);
    const identifier = input.identifier.trim();
    if (!identifier) {
      throw ApiError.of("VALIDATION", "Renseignez votre matricule ou votre adresse e-mail.", {
        identifier: "Champ obligatoire",
      });
    }
    if (!input.password) {
      throw ApiError.of("VALIDATION", "Saisissez votre mot de passe.", {
        password: "Champ obligatoire",
      });
    }

    const account = this.findByIdentifier(identifier);
    if (!account) {
      throw ApiError.of(
        "UNAUTHENTICATED",
        "Aucun compte trouvé pour cet identifiant sur cet appareil. Créez un compte pour commencer.",
        { identifier: "Aucun compte associé à cet identifiant" },
      );
    }
    if (input.password !== account.password) {
      throw ApiError.of("UNAUTHENTICATED", "Mot de passe incorrect.", {
        password: "Mot de passe incorrect",
      });
    }

    return this.persist(account);
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    await demoDelay(380);
    const fields: Record<string, string> = {};
    if (!input.prenom?.trim()) fields.prenom = "Le prénom est obligatoire";
    if (!input.nom?.trim()) fields.nom = "Le nom est obligatoire";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email ?? "")) fields.email = "Adresse e-mail invalide";
    if (!input.password || input.password.length < 8) fields.password = "8 caractères minimum";
    if (input.role === "learner" && !/^\d{8}$/.test(input.matricule ?? "")) {
      fields.matricule = "Le matricule UAC comporte 8 chiffres";
    }
    if (Object.keys(fields).length === 0) {
      const email = input.email.trim().toLowerCase();
      if (this.accounts().some((account) => account.email.toLowerCase() === email)) {
        fields.email = "Cet e-mail est déjà utilisé sur cet appareil";
      }
      if (
        input.role === "learner" &&
        input.matricule &&
        this.accounts().some((account) => account.matricule === input.matricule)
      ) {
        fields.matricule = "Ce matricule est déjà associé à un compte";
      }
    }
    if (Object.keys(fields).length > 0) {
      throw ApiError.of("VALIDATION", "Le formulaire contient des erreurs.", fields);
    }

    const account: StoredAccount = {
      id: uid("user"),
      prenom: input.prenom.trim(),
      nom: input.nom.trim(),
      email: input.email.trim(),
      role: input.role,
      teacherStatus: input.role === "teacher" ? "pending" : "none",
      matricule: input.role === "learner" ? input.matricule : undefined,
      faculty: input.faculty,
      department: input.department?.trim() ?? "",
      title: undefined,
      subjects: input.role === "teacher" ? input.subjects ?? [] : undefined,
      photoUrl: undefined,
      level: computeLevel(0),
      streakDays: 0,
      credits: 0,
      joinedAt: nowIso(),
      password: input.password,
    };

    const session = this.persist(account);
    await notificationService.createLocal({
      type: "system",
      title: `Bienvenue sur Campusly, ${account.prenom} !`,
      message: "Votre compte est prêt : explorez la bibliothèque d'épreuves et vos révisions.",
      href: "/dashboard",
    });
    return session;
  }

  async logout(): Promise<void> {
    await demoDelay(120);
    this.purgeSession();
  }

  async requestTeacherActivation(
    input: TeacherActivationInput,
  ): Promise<{ teacherStatus: TeacherStatus; message: string }> {
    await demoDelay(300);
    const fields: Record<string, string> = {};
    if (!/^\d{8}$/.test(input.matricule)) fields.matricule = "Matricule UAC invalide";
    if (!input.department?.trim()) fields.department = "Département obligatoire";
    if (!input.title?.trim()) fields.title = "Grade obligatoire";
    if (Object.keys(fields).length > 0) {
      throw ApiError.of("VALIDATION", "La demande est incomplète.", fields);
    }

    const current = await this.getSession();
    if (!current) throw ApiError.of("UNAUTHENTICATED", "Connectez-vous pour demander une activation.");
    const account = this.accountById(current.user.id);
    if (!account) throw ApiError.of("UNAUTHENTICATED", "Connectez-vous pour demander une activation.");

    // Toute demande reste « en attente » : la validation est un acte serveur.
    const updated: StoredAccount = {
      ...account,
      role: "teacher",
      teacherStatus: "pending",
      matricule: input.matricule,
      faculty: input.faculty,
      department: input.department,
      title: input.title,
    };
    this.persist(updated);

    return {
      teacherStatus: "pending",
      message:
        "Demande enregistrée localement. En production, le secrétariat académique valide le statut enseignant.",
    };
  }

  async updateProfile(input: ProfileUpdateInput): Promise<UserProfile> {
    await demoDelay(200);
    const current = await this.getSession();
    if (!current) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");
    const account = this.accountById(current.user.id);
    if (!account) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");
    const updated: StoredAccount = { ...account, ...input };
    this.persist(updated);
    return toProfile(updated);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await demoDelay(250);
    if (!newPassword || newPassword.length < 8) {
      throw ApiError.of("VALIDATION", "Le nouveau mot de passe est invalide.", {
        newPassword: "8 caractères minimum",
      });
    }
    const current = await this.getSession();
    if (!current) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");
    const account = this.accountById(current.user.id);
    if (!account) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");
    if (currentPassword !== account.password) {
      throw ApiError.of("VALIDATION", "Le mot de passe actuel est incorrect.", {
        currentPassword: "Mot de passe actuel incorrect",
      });
    }
    this.persist({ ...account, password: newPassword });
  }

  async deleteAccount(): Promise<void> {
    await demoDelay(200);
    const current = await this.getSession();
    if (!current) throw ApiError.of("UNAUTHENTICATED", "Aucune session active.");
    this.saveAccounts(this.accounts().filter((account) => account.id !== current.user.id));
    this.purgeSession();
  }

  /** Compteurs des comptes inscrits sur cet appareil (sans backend). */
  localCounts(): { users: number; learners: number; teachers: number; pendingTeacherRequests: number } {
    const accounts = this.accounts();
    return {
      users: accounts.length,
      learners: accounts.filter((account) => account.role === "learner").length,
      teachers: accounts.filter((account) => account.role === "teacher").length,
      pendingTeacherRequests: accounts.filter((account) => account.teacherStatus === "pending").length,
    };
  }
}

export const authService = new AuthService();
