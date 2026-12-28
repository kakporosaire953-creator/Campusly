import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/**
 * Comptes du backend et accès aux pages de l'espace connecté.
 *
 * Le client API est branché sur les fonctions serveur réelles
 * (tests/backendMock.ts) contre une base temporaire : aucun compte
 * pré-créé, aucune session automatique — sans inscription,
 * `getSession()` renvoie `null` et les pages renvoient vers /auth.
 */

const replace = vi.fn();
const push = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), forward: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/dashboard/epreuves",
  useSearchParams: () => searchParams,
}));

vi.mock("@/services/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api/client")>();
  const { createMockApiClient } = await import("./backendMock");
  return { ...actual, apiClient: createMockApiClient(actual.ApiError) };
});

const { authService } = await import("@/services/authService");
const { notificationService } = await import("@/services/notificationService");
const { SessionProvider } = await import("@/features/auth/SessionProvider");
const { AppShell } = await import("@/components/layout/AppShell");
const { AuthForms } = await import("@/features/auth/AuthForms");
const { ToastProvider } = await import("@/components/ui/ToastProvider");
const { ThemeProvider } = await import("@/components/shared/theme/ThemeProvider");
const { I18nProvider } = await import("@/lib/i18n/provider");
const { getMessages } = await import("@/lib/i18n/dictionaries");

const LEARNER = {
  prenom: "Awa",
  nom: "Diop",
  email: "awa.diop@uac.bj",
  password: "mot-de-passe",
  role: "learner" as const,
  matricule: "12345678",
  faculty: "FLLAC" as const,
  department: "Anglais",
};

function renderShell() {
  return render(
    <ThemeProvider>
      <I18nProvider locale="fr" messages={getMessages("fr")}>
        <ToastProvider>
          <SessionProvider>
            <AppShell>contenu de la page</AppShell>
          </SessionProvider>
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>,
  );
}

function renderAuth() {
  return render(
    <ThemeProvider>
      <I18nProvider locale="fr" messages={getMessages("fr")}>
        <ToastProvider>
          <SessionProvider>
            <AuthForms />
          </SessionProvider>
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>,
  );
}

describe("comptes backend (aucun compte precree)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
    push.mockClear();
    searchParams = new URLSearchParams();
  });

  it("renvoie vers /auth en conservant la page demandée", async () => {
    await authService.logout();
    renderShell();

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(`/auth?next=${encodeURIComponent("/dashboard/epreuves")}`),
    );
  });

  it("aucune session automatique sans compte inscrit", async () => {
    expect(await authService.getSession()).toBeNull();
    expect(await authService.getSession()).toBeNull();
  });

  it("l'inscription crée un compte, puis la connexion le retrouve", async () => {
    const registered = await authService.register({ ...LEARNER });
    expect(registered.user.id.startsWith("user-")).toBe(true);
    expect(registered.user.email).toBe(LEARNER.email);
    expect(registered.user.role).toBe("learner");

    await authService.logout();
    expect(await authService.getSession()).toBeNull();

    // Mauvais mot de passe : refusé.
    await expect(
      authService.login({ identifier: LEARNER.email, password: "mauvais-mot-de-passe" }),
    ).rejects.toThrow();

    // Par e-mail puis par matricule : même compte.
    const byEmail = await authService.login({ identifier: LEARNER.email, password: LEARNER.password });
    expect(byEmail.user.id).toBe(registered.user.id);

    await authService.logout();
    const byMatricule = await authService.login({ identifier: LEARNER.matricule, password: LEARNER.password });
    expect(byMatricule.user.id).toBe(registered.user.id);
  });

  it("les anciens identifiants de démonstration sont refusés", async () => {
    await expect(authService.login({ identifier: "23180001", password: "nimporte" })).rejects.toThrow();
    await expect(authService.login({ identifier: "prof.agboton", password: "nimporte" })).rejects.toThrow();
    await expect(authService.login({ identifier: "admin.sossou", password: "nimporte" })).rejects.toThrow();
    expect(await authService.getSession()).toBeNull();
  });

  it("une ancienne session locale héritée est ignorée et nettoyée", async () => {
    window.localStorage.setItem(
      "campusly.web.demo.v1.session",
      JSON.stringify({
        user: { id: "demo-user-learner" },
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      }),
    );

    expect(await authService.getSession()).toBeNull();
    expect(window.localStorage.getItem("campusly.web.demo.v1.session")).toBeNull();
  });

  it("la connexion par le formulaire ignore une redirection externe (?next)", async () => {
    await authService.register({ ...LEARNER });
    await authService.logout();
    searchParams = new URLSearchParams("next=https%3A%2F%2Fevil.example");
    const { container } = renderAuth();

    const user = userEvent.setup();
    await user.type(container.querySelector("#loginIdentifier")!, LEARNER.email);
    await user.type(container.querySelector("#loginPassword")!, LEARNER.password);
    await user.click(await screen.findByRole("button", { name: /^se connecter$/i }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"), { timeout: 3000 });
    expect(push.mock.calls.flat().join(" ")).not.toContain("evil.example");
  });

  it("crédits à zéro au départ et notification de bienvenue", async () => {
    const registered = await authService.register({ ...LEARNER });
    expect(registered.user.credits).toBe(0);

    const notifications = await notificationService.list();
    expect(notifications.unread).toBeGreaterThanOrEqual(1);
    expect(notifications.items[0]?.title).toContain("Bienvenue");
  });

  it("changement de mot de passe puis suppression de compte", async () => {
    await authService.register({ ...LEARNER });

    await expect(authService.changePassword("mauvais", "nouveau-mot-de-passe")).rejects.toThrow();
    await authService.changePassword(LEARNER.password, "nouveau-mot-de-passe");

    await authService.logout();
    await expect(
      authService.login({ identifier: LEARNER.email, password: LEARNER.password }),
    ).rejects.toThrow();
    const relogged = await authService.login({
      identifier: LEARNER.email,
      password: "nouveau-mot-de-passe",
    });
    expect(relogged.user.email).toBe(LEARNER.email);

    await authService.deleteAccount();
    expect(await authService.getSession()).toBeNull();
    await expect(
      authService.login({ identifier: LEARNER.email, password: "nouveau-mot-de-passe" }),
    ).rejects.toThrow();
  });

  it("aucun bouton « explorer sans compte » ni mention de comptes démo", async () => {
    renderAuth();

    expect(await screen.findByRole("button", { name: /^se connecter$/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /explorer sans compte/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/prof\.agboton|admin\.sossou/)).not.toBeInTheDocument();
  });

  it("n'affiche plus de bandeau de démonstration ni de badge fictif", () => {
    renderShell();

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByText(/Mode démonstration/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Données de démonstration/i)).not.toBeInTheDocument();
  });

  it("conserve la structure .app-shell > .app-layout (sidebar + contenu)", () => {
    renderShell();

    const layout = document.querySelector(".app-layout");
    const shell = document.querySelector(".app-shell");

    expect(shell).not.toBeNull();
    expect(layout).not.toBeNull();
    // `.app-layout` est un flex row historique : il ne doit contenir que la
    // barre latérale et la zone de contenu.
    expect(layout?.parentElement).toBe(shell);
    expect(layout?.children).toHaveLength(2);
  });

  it("le bouton hamburger ouvre réellement le menu de navigation (tablette / mobile)", async () => {
    renderShell();

    const toggle = await screen.findByRole("button", { name: /ouvrir la navigation/i });
    const sidebar = document.getElementById("appSidebar");
    expect(sidebar).not.toBeNull();
    expect(sidebar).not.toHaveClass("open");

    const user = userEvent.setup();
    await user.click(toggle);

    // `.open` pilote le composant, `.show` est la classe attendue par la
    // feuille historique : les deux doivent être présentes pour que le menu
    // s'affiche sur tablette et mobile.
    expect(sidebar).toHaveClass("open");
    expect(sidebar).toHaveClass("show");
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await user.click(screen.getByRole("button", { name: /fermer le menu/i }));
    expect(sidebar).not.toHaveClass("open");
  });

  it("affiche un message « connexion requise » quand une page est demandée", async () => {
    await authService.logout();
    searchParams = new URLSearchParams("next=%2Fadmin");
    renderAuth();

    // Le <div role="status"> de la zone de notification existe aussi : on cible le texte.
    expect(await screen.findByText(/connexion requise/i)).toBeInTheDocument();
  });
});

describe("mot de passe oublié — parcours UI complet", () => {
  it("demande un lien, saisit le jeton reçu, réinitialise et revient à la connexion", async () => {
    const user = userEvent.setup();
    await authService.register({ ...LEARNER });
    await authService.logout();

    renderAuth();
    await user.click(await screen.findByRole("button", { name: /mot de passe oublié/i }));

    await user.type(screen.getByLabelText(/e-mail ou matricule/i), LEARNER.email);
    await user.click(screen.getByRole("button", { name: /envoyer la demande/i }));

    // Réponse générique affichée, puis second temps du formulaire.
    expect(await screen.findByText(/Demande enregistrée/i)).toBeInTheDocument();

    // Le secrétariat transmet le jeton au titulaire : on le récupère ici
    // par le cœur métier (en production : journal serveur, jamais l'API).
    const { requestPasswordReset } = await import("@/server/auth");
    const { token } = requestPasswordReset(LEARNER.email);
    expect(token).toBeTruthy();

    await user.type(screen.getByLabelText(/jeton de réinitialisation/i), token!);
    await user.type(screen.getByLabelText("Mot de passe"), "nouveau-mot-de-passe");
    await user.type(screen.getByLabelText("Confirmer le mot de passe"), "nouveau-mot-de-passe");
    await user.click(screen.getByRole("button", { name: /définir le nouveau mot de passe/i }));

    // De retour à la connexion, identifiant pré-rempli…
    expect(await screen.findByLabelText(/e-mail ou matricule/i)).toBeInTheDocument();
    // …et le nouveau mot de passe fonctionne vraiment côté serveur.
    const session = await authService.login({ identifier: LEARNER.email, password: "nouveau-mot-de-passe" });
    expect(session.user.email).toBe(LEARNER.email);
    await expect(
      authService.login({ identifier: LEARNER.email, password: LEARNER.password }),
    ).rejects.toThrow();
  });
});
