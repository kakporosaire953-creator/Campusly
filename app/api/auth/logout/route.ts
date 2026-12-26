import { destroySession } from "@/server/auth";
import {
  clearSessionCookieHeader,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  tokenFromRequest,
} from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/logout — invalide la session serveur et efface le cookie. */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  destroySession(tokenFromRequest(request));
  return jsonSuccess({ ok: true }, 200, { "set-cookie": clearSessionCookieHeader() });
}
