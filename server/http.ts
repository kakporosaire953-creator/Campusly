/**
 * Backend Campusly — helpers HTTP des route handlers (serveur uniquement)
 * --------------------------------------------------------------------------
 * Enveloppe uniforme : succès { ok: true, data } / échec { ok: false, error }
 * (mêmes formes que types/common.ts, consommées par services/api/client.ts).
 * Session : cookie httpOnly `campusly_session`, SameSite=Lax, Secure en
 * production, 30 jours. Les mutations vérifient l'origine quand elle est
 * présente (protection CSRF de base pour les cookies).
 */

import type { ApiErrorBody } from "@/types";
import { AuthError, getSessionUser, type SessionIdentity } from "./auth";

export const SESSION_COOKIE = "campusly_session";
const SESSION_MAX_AGE = 30 * 86_400;

export function tokenFromRequest(request: Request): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName === SESSION_COOKIE) {
      const value = rest.join("=");
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

function cookieSuffix(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${secure}`;
}

export function sessionCookieHeader(token: string, expiresAt: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Expires=${new Date(expiresAt).toUTCString()}${cookieSuffix()}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; Expires=Thu, 01 Jan 1970 00:00:00 GMT${cookieSuffix()}`;
}

export function jsonSuccess(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify({ ok: true, data }), {
    status,
    headers: { "content-type": "application/json", ...(extraHeaders ?? {}) },
  });
}

export function jsonError(error: ApiErrorBody, status: number, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { "content-type": "application/json", ...(extraHeaders ?? {}) },
  });
}

export function authErrorResponse(error: unknown): Response {
  if (error instanceof AuthError) {
    return jsonError({ code: error.code, message: error.message, fields: error.fields }, error.status);
  }
  return jsonError({ code: "INTERNAL", message: "Erreur interne du serveur." }, 500);
}

/** Corps JSON tolérant : un corps absent/illisible vaut {} (validation ensuite). */
export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const value: unknown = await request.json();
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, never>;
    }
  } catch {
    /* corps vide : les validations métier répondront */
  }
  return {};
}

/** Anti-CSRF de base : si une Origin est envoyée, elle doit être celle du site. */
export function mutatingOriginOk(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function forbiddenOriginResponse(): Response {
  return jsonError({ code: "FORBIDDEN", message: "Origine de la requête non autorisée." }, 403);
}

export interface AuthenticatedRequest extends SessionIdentity {
  token: string;
}

/** Résout la session du cookie ou lève une AuthError 401. */
export function requireSession(request: Request): AuthenticatedRequest {
  const token = tokenFromRequest(request);
  const session = getSessionUser(token);
  if (!session || !token) {
    throw new AuthError(401, "UNAUTHENTICATED", "Aucune session active.");
  }
  return { ...session, token };
}
