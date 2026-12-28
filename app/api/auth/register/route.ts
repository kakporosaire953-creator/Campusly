import { registerUser } from "@/server/auth";
import {
  authErrorResponse,
  clientIp,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
  sessionCookieHeader,
} from "@/server/http";
import type { RegisterInput } from "@/types/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/register — crée un compte réel côté serveur + session. */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const body = (await readJsonBody(request)) as unknown as RegisterInput;
    const issued = registerUser(body, { ip: clientIp(request) });
    return jsonSuccess(
      { user: issued.user, expiresAt: issued.expiresAt },
      201,
      { "set-cookie": sessionCookieHeader(issued.token, issued.expiresAt) },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
