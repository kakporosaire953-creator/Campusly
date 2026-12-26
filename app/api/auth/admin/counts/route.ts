import { AuthError, getUserCounts } from "@/server/auth";
import { authErrorResponse, jsonSuccess, requireSession } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/auth/admin/counts — compteurs réels des comptes, rôle admin requis. */
export async function GET(request: Request) {
  try {
    const session = requireSession(request);
    if (session.user.role !== "admin") {
      throw new AuthError(403, "FORBIDDEN", "Panneau administrateur réservé aux comptes administrateurs.");
    }
    return jsonSuccess(getUserCounts());
  } catch (error) {
    return authErrorResponse(error);
  }
}
