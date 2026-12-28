/**
 * Faux transport de test pour le backend d'authentification.
 * --------------------------------------------------------------------------
 * Les tests n'ouvrent aucun réseau : ce mock-naïf fait office de client HTTP
 * en appelant DIRECTEMENT les fonctions serveur réelles (`server/auth.ts`)
 * contre la base temporaire isolée par tests/setup.ts. Le jeton de session
 * de test vit dans le localStorage JSdom (effacé entre chaque test), comme
 * le cookie httpOnly le ferait dans un vrai navigateur.
 */

import * as server from "@/server/auth";
import type { ApiClient, ApiError as ApiErrorType } from "@/services/api/client";
import type { LoginInput, ProfileUpdateInput, RegisterInput, TeacherActivationInput } from "@/types/auth";

type ApiErrorCtor = typeof ApiErrorType;

const TOKEN_KEY = "campusly.test.session-token";

function getToken(): string | null {
  return window.localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string | null): void {
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

function guard<T>(ApiErrorCtor: ApiErrorCtor, run: () => T): T {
  try {
    return run();
  } catch (error) {
    if (error instanceof server.AuthError) {
      throw new ApiErrorCtor({ code: error.code, message: error.message, fields: error.fields }, error.status);
    }
    throw error;
  }
}

export function createMockApiClient(ApiErrorCtor: ApiErrorCtor): ApiClient {
  const sessionOrThrow = () =>
    guard(ApiErrorCtor, () => {
      const session = server.getSessionUser(getToken());
      if (!session) throw new server.AuthError(401, "UNAUTHENTICATED", "Aucune session active.");
      return session;
    });
  const notFound = (path: string) =>
    new ApiErrorCtor({ code: "NOT_FOUND", message: `Route de test inconnue : ${path}` }, 404);

  const client = {
    async get(path: string) {
      if (path === "/api/auth/session") {
        return guard(ApiErrorCtor, () => {
          const session = server.getSessionUser(getToken());
          return session ? { user: session.user, expiresAt: session.expiresAt } : { user: null };
        });
      }
      if (path === "/api/auth/admin/counts") {
        return guard(ApiErrorCtor, () => {
          if (sessionOrThrow().user.role !== "admin") {
            throw new server.AuthError(403, "FORBIDDEN", "Panneau administrateur réservé aux comptes administrateurs.");
          }
          return server.getUserCounts();
        });
      }
      throw notFound(path);
    },

    async post(path: string, body?: unknown) {
      const input = (body ?? {}) as Record<string, unknown>;
      if (path === "/api/auth/register" || path === "/api/auth/login") {
        return guard(ApiErrorCtor, () => {
          const issued =
            path === "/api/auth/register"
              ? server.registerUser(input as unknown as RegisterInput)
              : server.loginUser(input as unknown as LoginInput);
          setToken(issued.token);
          return { user: issued.user, expiresAt: issued.expiresAt };
        });
      }
      if (path === "/api/auth/logout") {
        return guard(ApiErrorCtor, () => {
          server.destroySession(getToken());
          setToken(null);
          return { ok: true };
        });
      }
      if (path === "/api/auth/password") {
        return guard(ApiErrorCtor, () => {
          server.changePasswordUser(
            sessionOrThrow().user.id,
            typeof input.currentPassword === "string" ? input.currentPassword : "",
            typeof input.newPassword === "string" ? input.newPassword : "",
            getToken(),
          );
          return { ok: true };
        });
      }
      if (path === "/api/auth/password-reset") {
        // Même contrat que la vraie route : réponse générique, jeton jamais exposé.
        return guard(ApiErrorCtor, () => {
          server.requestPasswordReset(typeof input.identifier === "string" ? input.identifier : "");
          return { sent: true as const };
        });
      }
      if (path === "/api/auth/password-reset/confirm") {
        return guard(ApiErrorCtor, () => {
          server.confirmPasswordReset(
            typeof input.token === "string" ? input.token : "",
            typeof input.newPassword === "string" ? input.newPassword : "",
          );
          return { ok: true };
        });
      }
      if (path === "/api/auth/teacher-activation") {
        return guard(ApiErrorCtor, () =>
          server.requestTeacherActivationUser(sessionOrThrow().user.id, input as unknown as TeacherActivationInput),
        );
      }
      throw notFound(path);
    },

    async patch(path: string, body?: unknown) {
      if (path === "/api/auth/me") {
        return guard(ApiErrorCtor, () => ({
          user: server.updateProfileUser(sessionOrThrow().user.id, (body ?? {}) as ProfileUpdateInput),
        }));
      }
      throw notFound(path);
    },

    async delete(path: string) {
      if (path === "/api/auth/account") {
        return guard(ApiErrorCtor, () => {
          server.deleteUser(sessionOrThrow().user.id);
          setToken(null);
          return { ok: true };
        });
      }
      throw notFound(path);
    },
  };

  return client as unknown as ApiClient;
}
