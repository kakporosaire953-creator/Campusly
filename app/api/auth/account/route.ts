import { deleteUser } from "@/server/auth";
import {
  authErrorResponse,
  clearSessionCookieHeader,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  requireSession,
} from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** DELETE /api/auth/account — supprime le compte, ses sessions et le cookie. */
export async function DELETE(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const session = requireSession(request);
    deleteUser(session.user.id);
    return jsonSuccess({ ok: true }, 200, { "set-cookie": clearSessionCookieHeader() });
  } catch (error) {
    return authErrorResponse(error);
  }
}
