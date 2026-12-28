import { requestPasswordReset } from "@/server/auth";
import {
  authErrorResponse,
  clientIp,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
} from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/auth/password-reset — demande de réinitialisation.
 *
 * Réponse TOUJOURS générique `{ sent: true }`, qu'un compte existe ou non
 * (aucune énumération possible). Si le compte existe, un jeton à usage
 * unique (1 h, SHA-256 stocké) est créé côté serveur et journalisé pour
 * remise au titulaire par le secrétariat — il n'est jamais renvoyé ici.
 */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const body = await readJsonBody(request);
    requestPasswordReset(typeof body.identifier === "string" ? body.identifier : "", {
      ip: clientIp(request),
    });
    return jsonSuccess({ sent: true });
  } catch (error) {
    return authErrorResponse(error);
  }
}
