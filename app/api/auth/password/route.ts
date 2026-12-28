import { changePasswordUser } from "@/server/auth";
import {
  authErrorResponse,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
  requireSession,
} from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/password — vérifie l'actuel, hache le nouveau, garde la session. */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const session = requireSession(request);
    const body = await readJsonBody(request);
    changePasswordUser(
      session.user.id,
      typeof body.currentPassword === "string" ? body.currentPassword : "",
      typeof body.newPassword === "string" ? body.newPassword : "",
      session.token,
    );
    return jsonSuccess({ ok: true });
  } catch (error) {
    return authErrorResponse(error);
  }
}
