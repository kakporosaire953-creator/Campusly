import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AuthError,
  changePasswordUser,
  confirmPasswordReset,
  databasePath,
  deleteUser,
  getSessionUser,
  getUserCounts,
  loginUser,
  registerUser,
  requestPasswordReset,
  requestTeacherActivationUser,
  updateProfileUser,
} from "@/server/auth";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { GET as sessionRoute } from "@/app/api/auth/session/route";
import { POST as resetRequestRoute } from "@/app/api/auth/password-reset/route";
import { POST as resetConfirmRoute } from "@/app/api/auth/password-reset/confirm/route";

/**
 * Backend d'authentification réel : comptes et sessions côté serveur,
 * mots de passe hachés, base temporaire isolée (tests/setup.ts).
 * Aucun compte pré-créé n'existe : tout part de l'inscription.
 */

const LEARNER = {
  prenom: "Awa",
  nom: "Diop",
  email: "awa.backend@uac.bj",
  password: "mot-de-passe",
  role: "learner" as const,
  matricule: "44556677",
  faculty: "FAST" as const,
  department: "Mathématiques",
};

describe("backend auth — inscription et sessions", () => {
  it("crée un compte serveur et une session résoluble par son jeton", () => {
    const issued = registerUser({ ...LEARNER });
    expect(issued.user.id.startsWith("user-")).toBe(true);
    expect(issued.user.email).toBe(LEARNER.email);
    expect(issued.user.credits).toBe(0);
    // Le profil public ne contient jamais le mot de passe ni son haché.
    expect(issued.user).not.toHaveProperty("password");
    expect(issued.user).not.toHaveProperty("passwordHash");

    const session = getSessionUser(issued.token);
    expect(session?.user.id).toBe(issued.user.id);
    expect(session?.expiresAt).toBe(issued.expiresAt);
    expect(getSessionUser("jeton-inconnu")).toBeNull();
    expect(getSessionUser(null)).toBeNull();
  });

  it("refuse les doublons d'e-mail et de matricule", () => {
    registerUser({ ...LEARNER });
    expect(() => registerUser({ ...LEARNER })).toThrow(AuthError);
    try {
      registerUser({ ...LEARNER, matricule: "99887766" });
      throw new Error("ne devait pas passer");
    } catch (error) {
      expect(error).toBeInstanceOf(AuthError);
      expect((error as AuthError).fields?.email).toBeDefined();
      expect((error as AuthError).status).toBe(409);
    }
    try {
      registerUser({ ...LEARNER, email: "autre@uac.bj" });
      throw new Error("ne devait pas passer");
    } catch (error) {
      expect((error as AuthError).fields?.matricule).toBeDefined();
    }
  });

  it("valide les champs à l'inscription (matricule 8 chiffres, mot de passe 8+)", () => {
    expect(() => registerUser({ ...LEARNER, matricule: "123" })).toThrow(AuthError);
    expect(() => registerUser({ ...LEARNER, password: "court" })).toThrow(AuthError);
    expect(() => registerUser({ ...LEARNER, email: "pas-un-email" })).toThrow(AuthError);
    expect(getUserCounts().users).toBe(0);
  });

  it("connecte par e-mail ou matricule, et refuse un mauvais mot de passe", () => {
    const registered = registerUser({ ...LEARNER });
    expect(() =>
      loginUser({ identifier: LEARNER.email, password: "mauvais-mot-de-passe" }),
    ).toThrow(AuthError);
    // Aucun ancien identifiant pré-créé ne fonctionne.
    expect(() => loginUser({ identifier: "23180001", password: "nimporte" })).toThrow(AuthError);
    expect(() => loginUser({ identifier: "admin.sossou", password: "nimporte" })).toThrow(AuthError);

    const byEmail = loginUser({ identifier: LEARNER.email, password: LEARNER.password });
    const byMatricule = loginUser({ identifier: LEARNER.matricule, password: LEARNER.password });
    expect(byEmail.user.id).toBe(registered.user.id);
    expect(byMatricule.user.id).toBe(registered.user.id);
    expect(byEmail.token).not.toBe(byMatricule.token);
  });
});

describe("backend auth — profil protégé", () => {
  it("applique la liste blanche : rôle et crédits ne sont jamais modifiables par le client", () => {
    const issued = registerUser({ ...LEARNER });
    const updated = updateProfileUser(issued.user.id, {
      department: "Physique",
      // Tentatives de privilège : doivent être ignorées par le serveur.
      role: "admin",
      credits: 9999,
    } as never);
    expect(updated.department).toBe("Physique");
    expect(updated.role).toBe("learner");
    expect(updated.credits).toBe(0);
  });

  it("enregistre les préférences WhatsApp validées, refuse un numéro invalide", () => {
    const issued = registerUser({ ...LEARNER });
    const updated = updateProfileUser(issued.user.id, {
      whatsappAlerts: {
        phone: "+22997123456",
        newExams: true,
        revisionReminders: false,
        examReminders: true,
      },
    });
    expect(updated.whatsappAlerts?.phone).toBe("+22997123456");
    expect(updated.whatsappAlerts?.newExams).toBe(true);
    expect(() =>
      updateProfileUser(issued.user.id, {
        whatsappAlerts: { phone: "12345", newExams: true, revisionReminders: true, examReminders: true },
      }),
    ).toThrow(AuthError);
  });

  it("recalcule le niveau depuis l'XP fourni, jamais les champs du client", () => {
    const issued = registerUser({ ...LEARNER });
    const updated = updateProfileUser(issued.user.id, {
      level: { key: "expert", name: "Expert fictif", xp: 120, nextLevelName: "?", nextThreshold: 1, progressPercent: 1 },
      streakDays: 4,
    });
    expect(updated.level.xp).toBe(120);
    expect(updated.level.key).toBe("beginner");
    expect(updated.streakDays).toBe(4);
  });
});

describe("backend auth — mot de passe, activation, suppression", () => {
  it("change le mot de passe, garde la session courante et invalide les autres", () => {
    const first = registerUser({ ...LEARNER });
    const secondDevice = loginUser({ identifier: LEARNER.email, password: LEARNER.password });

    expect(() =>
      changePasswordUser(first.user.id, "mauvais-actuel", "nouveau-mot-de-passe"),
    ).toThrow(AuthError);

    changePasswordUser(first.user.id, LEARNER.password, "nouveau-mot-de-passe", first.token);
    expect(getSessionUser(first.token)?.user.id).toBe(first.user.id);
    expect(getSessionUser(secondDevice.token)).toBeNull();

    expect(() => loginUser({ identifier: LEARNER.email, password: LEARNER.password })).toThrow(AuthError);
    expect(loginUser({ identifier: LEARNER.email, password: "nouveau-mot-de-passe" }).user.id).toBe(first.user.id);
  });

  it("passe un enseignant en attente (pending), jamais vérifié automatiquement", () => {
    const issued = registerUser({ ...LEARNER });
    const result = requestTeacherActivationUser(issued.user.id, {
      matricule: "77889900",
      faculty: "FAST",
      department: "Mathématiques",
      title: "Maître de conférences",
    });
    expect(result.teacherStatus).toBe("pending");
    const session = getSessionUser(issued.token);
    expect(session?.user.role).toBe("teacher");
    expect(session?.user.teacherStatus).toBe("pending");

    // Un autre compte ne peut pas revendiquer le même matricule.
    const other = registerUser({ ...LEARNER, email: "autre@uac.bj", matricule: "11223344" });
    expect(() =>
      requestTeacherActivationUser(other.user.id, {
        matricule: "77889900",
        faculty: "FAST",
        department: "Physique",
        title: "Professeur",
      }),
    ).toThrow(AuthError);
  });

  it("supprime le compte et toutes ses sessions", () => {
    const issued = registerUser({ ...LEARNER });
    deleteUser(issued.user.id);
    expect(getSessionUser(issued.token)).toBeNull();
    expect(() => loginUser({ identifier: LEARNER.email, password: LEARNER.password })).toThrow(AuthError);
    expect(getUserCounts().users).toBe(0);
  });

  it("compte les utilisateurs réels par rôle", () => {
    registerUser({ ...LEARNER });
    registerUser({ ...LEARNER, email: "prof@uac.bj", role: "teacher", matricule: undefined });
    expect(getUserCounts()).toEqual({ users: 2, learners: 1, teachers: 1, pendingTeacherRequests: 1 });
  });
});

describe("backend auth — route HTTP et cookie de session", () => {
  it("POST /api/auth/register crée le compte et pose le cookie httpOnly", async () => {
    const response = await registerRoute(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify(LEARNER),
      }),
    );
    expect(response.status).toBe(201);
    const payload = (await response.json()) as { ok: boolean; data: { user: { email: string } } };
    expect(payload.ok).toBe(true);
    expect(payload.data.user.email).toBe(LEARNER.email);

    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("campusly_session=");
    expect(cookie).toContain("HttpOnly");
    const token = decodeURIComponent(cookie.split("campusly_session=")[1].split(";")[0]);

    const sessionResponse = await sessionRoute(
      new Request("http://localhost:3000/api/auth/session", {
        headers: { cookie: `campusly_session=${token}` },
      }),
    );
    const sessionPayload = (await sessionResponse.json()) as { data: { user: { email: string } | null } };
    expect(sessionPayload.data.user?.email).toBe(LEARNER.email);
  });

  it("POST /api/auth/register refuse une origine étrangère (CSRF)", async () => {
    const response = await registerRoute(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://evil.example", host: "localhost:3000" },
        body: JSON.stringify(LEARNER),
      }),
    );
    expect(response.status).toBe(403);
    expect(getUserCounts().users).toBe(0);
  });
});

describe("backend auth — durcissement (anti-force-brute, réinitialisation, base protégée)", () => {
  it("bloque les échecs de connexion répétés (429) même avec le bon mot de passe ensuite", () => {
    registerUser({ ...LEARNER });
    const meta = { ip: "203.0.113.1" };
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(() =>
        loginUser({ identifier: LEARNER.email, password: "mauvais-mot-de-passe" }, meta),
      ).toThrow(AuthError);
    }
    try {
      loginUser({ identifier: LEARNER.email, password: LEARNER.password }, meta);
      throw new Error("ne devait pas passer");
    } catch (error) {
      expect(error).toBeInstanceOf(AuthError);
      expect((error as AuthError).status).toBe(429);
      expect((error as AuthError).code).toBe("RATE_LIMITED");
    }
    // Une autre adresse IP n'est pas bloquée par les échecs de la première.
    expect(
      loginUser({ identifier: LEARNER.email, password: LEARNER.password }, { ip: "198.51.100.7" }).user.email,
    ).toBe(LEARNER.email);
  });

  it("limite les inscriptions par adresse IP", () => {
    const meta = { ip: "203.0.113.9" };
    for (let i = 0; i < 10; i += 1) {
      registerUser(
        { ...LEARNER, email: `limite${i}@uac.bj`, matricule: String(10000000 + i) },
        meta,
      );
    }
    expect(() =>
      registerUser({ ...LEARNER, email: "limite10@uac.bj", matricule: "10000010" }, meta),
    ).toThrow(AuthError);
    expect(getUserCounts().users).toBe(10);
  });

  it("réinitialise le mot de passe par jeton à usage unique et invalide les sessions", () => {
    const issued = registerUser({ ...LEARNER });
    const otherDevice = loginUser({ identifier: LEARNER.email, password: LEARNER.password });

    const request = requestPasswordReset(LEARNER.email);
    expect(request.sent).toBe(true);
    expect(request.token).toBeTruthy();
    // Identifiant inconnu : même réponse générique, aucun jeton créé.
    expect(requestPasswordReset("personne@uac.bj")).toEqual({ sent: true, token: null });

    expect(() => confirmPasswordReset("jeton-inconnu", "nouveau-mot-de-passe")).toThrow(AuthError);
    expect(() => confirmPasswordReset(request.token!, "court")).toThrow(AuthError);

    expect(confirmPasswordReset(request.token!, "nouveau-mot-de-passe")).toEqual({ ok: true });
    // Usage unique : le même jeton ne passe plus.
    expect(() => confirmPasswordReset(request.token!, "autre-mot-de-passe")).toThrow(AuthError);
    // Toutes les sessions du compte sont invalidées.
    expect(getSessionUser(issued.token)).toBeNull();
    expect(getSessionUser(otherDevice.token)).toBeNull();
    // L'ancien mot de passe est refusé, le nouveau fonctionne.
    expect(() => loginUser({ identifier: LEARNER.email, password: LEARNER.password })).toThrow(AuthError);
    expect(loginUser({ identifier: LEARNER.email, password: "nouveau-mot-de-passe" }).user.id).toBe(issued.user.id);
  });

  it("réinitialisation via les routes HTTP : réponse générique sans jeton, confirmation complète", async () => {
    registerUser({ ...LEARNER });
    const post = (url: string, body: unknown) =>
      new Request(url, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify(body),
      });

    const requestResponse = await resetRequestRoute(
      post("http://localhost:3000/api/auth/password-reset", { identifier: LEARNER.email }),
    );
    expect(requestResponse.status).toBe(200);
    const requestText = await requestResponse.text();
    expect(JSON.parse(requestText)).toEqual({ ok: true, data: { sent: true } });

    // Le secrétariat transmet le jeton (journal serveur) : ici on le
    // récupère par le cœur métier, comme le ferait l'opérateur.
    const { token } = requestPasswordReset(LEARNER.email);
    expect(token).toBeTruthy();
    expect(requestText).not.toContain(token!);

    const confirmResponse = await resetConfirmRoute(
      post("http://localhost:3000/api/auth/password-reset/confirm", {
        token,
        newPassword: "nouveau-mot-de-passe",
      }),
    );
    expect(confirmResponse.status).toBe(200);
    expect(loginUser({ identifier: LEARNER.matricule, password: "nouveau-mot-de-passe" }).user.email).toBe(
      LEARNER.email,
    );
  });

  it("base illisible : copie de secours conservée et erreur 500, jamais de repartie à vide", () => {
    registerUser({ ...LEARNER });
    const file = databasePath();
    writeFileSync(file, "{ pas du json", "utf8");
    expect(() => getSessionUser("un-jeton")).toThrow(AuthError);
    try {
      registerUser({ ...LEARNER, email: "autre@uac.bj", matricule: "55667788" });
      throw new Error("ne devait pas passer");
    } catch (error) {
      expect(error).toBeInstanceOf(AuthError);
      expect((error as AuthError).status).toBe(500);
    }
    const siblings = readdirSync(path.dirname(file));
    expect(siblings.some((name) => name.includes(".corrupt-"))).toBe(true);
    // Le fichier fautif est toujours là : aucune donnée écrasée en silence.
    expect(readFileSync(file, "utf8")).toContain("pas du json");
    expect(existsSync(file)).toBe(true);
  });

  it("normalise l'e-mail à l'inscription et plafonne la longueur du mot de passe", () => {
    const issued = registerUser({ ...LEARNER, email: "  Awa.Backend@UAC.BJ " });
    expect(issued.user.email).toBe("awa.backend@uac.bj");
    expect(loginUser({ identifier: "AWA.BACKEND@uac.bj", password: LEARNER.password }).user.id).toBe(issued.user.id);
    expect(() =>
      registerUser({ ...LEARNER, email: "long@uac.bj", matricule: "66778899", password: "x".repeat(129) }),
    ).toThrow(AuthError);
  });
});
