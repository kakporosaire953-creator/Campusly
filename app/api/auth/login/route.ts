import { loginUser } from "@/server/auth";
import {
  authErrorResponse,
  clientIp,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
  sessionCookieHeader,
} from "@/server/http";
import type { LoginInput } from "@/types/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/login — e-mail ou matricule + mot de passe vérifié serveur. */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const body = (await readJsonBody(request)) as unknown as LoginInput;
    const issued = loginUser(body, { ip: clientIp(request) });
    return jsonSuccess(
      { user: issued.user, expiresAt: issued.expiresAt },
      200,
      { "set-cookie": sessionCookieHeader(issued.token, issued.expiresAt) },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
