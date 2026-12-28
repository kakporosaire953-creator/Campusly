/**
 * Client API — accès au backend Campusly (route handlers Next.js)
 * ---------------------------------------------------------------------------
 * Le backend d'authentification est réel (app/api/auth/*, serveur dans
 * `server/`). Les autres modules (quiz, notifications…) migrent par étapes :
 * leurs services gardent pour l'instant un fonctionnement local explicite.
 *
 * Voir `docs/BACKEND_AUTH.md` pour les endpoints d'authentification.
 */

import type { ApiErrorBody, ApiErrorCode } from "@/types";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly fields?: Record<string, string>;
  readonly status?: number;

  constructor(body: ApiErrorBody, status?: number) {
    super(body.message);
    this.name = "ApiError";
    this.code = body.code;
    this.fields = body.fields;
    this.status = status;
  }

  static of(code: ApiErrorCode, message: string, fields?: Record<string, string>): ApiError {
    return new ApiError({ code, message, fields });
  }
}

export interface RequestOptions {
  /** Jeton CSRF ou en-tête de corrélation, géré par le backend. */
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/**
 * Interface du client HTTP utilisé par les services frontend.
 * En production, l'implémentation utilisera `fetch` avec `credentials: "include"`
 * (cookie de session httpOnly Campusly) contre le backend de même origine.
 */
export interface ApiClient {
  get<T>(path: string, options?: RequestOptions): Promise<T>;
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  delete<T>(path: string, options?: RequestOptions): Promise<T>;
}

/**
 * Client HTTP réel — appelle les route handlers Next.js du backend Campusly
 * (`app/api/...`, même origine) avec `credentials: "include"` pour le cookie
 * de session httpOnly. Déplie l'enveloppe { ok, data } / { ok, error } et
 * convertit chaque échec en ApiError normalisée (code + champs par formulaire).
 */
export class HttpApiClient implements ApiClient {
  private async request<T>(method: string, path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    let response: Response;
    try {
      response = await fetch(path, {
        method,
        headers: {
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
          ...(options?.headers ?? {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: "include",
        signal: options?.signal,
      });
    } catch {
      throw ApiError.of(
        "BACKEND_UNAVAILABLE",
        "Backend Campusly injoignable. Vérifie que le serveur est démarré, puis réessaie.",
      );
    }

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; data?: T; error?: ApiErrorBody }
      | null;
    if (!response.ok || payload?.ok === false) {
      const error = payload?.error;
      throw new ApiError(
        {
          code: error?.code ?? "INTERNAL",
          message: error?.message ?? `Erreur du serveur (${response.status}).`,
          fields: error?.fields,
        },
        response.status,
      );
    }
    return payload?.data as T;
  }

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, undefined, options);
  }

  async post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, body, options);
  }

  async patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, body, options);
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, undefined, options);
  }
}

export const apiClient: ApiClient = new HttpApiClient();
