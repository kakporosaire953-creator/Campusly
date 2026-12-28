import { confirmPasswordReset } from "@/server/auth";
import {
  authErrorResponse,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
} from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/auth/password-reset/confirm — { token, newPassword }.
 * Valide le jeton (usage unique, 1 h), pose le nouveau mot de passe haché
 * et invalide toutes les sessions du compte.
 */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const body = await readJsonBody(request);
    const result = confirmPasswordReset(
      typeof body.token === "string" ? body.token : "",
      typeof body.newPassword === "string" ? body.newPassword : "",
    );
    return jsonSuccess(result);
  } catch (error) {
    return authErrorResponse(error);
  }
}
