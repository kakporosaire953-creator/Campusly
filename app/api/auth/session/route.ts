import { getSessionUser } from "@/server/auth";
import { authErrorResponse, jsonSuccess, tokenFromRequest } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/auth/session — { user, expiresAt } ou user=null si pas de session. */
export async function GET(request: Request) {
  try {
    const session = getSessionUser(tokenFromRequest(request));
    return jsonSuccess(session ? { user: session.user, expiresAt: session.expiresAt } : { user: null });
  } catch (error) {
    return authErrorResponse(error);
  }
}
