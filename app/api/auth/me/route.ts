import { updateProfileUser } from "@/server/auth";
import {
  authErrorResponse,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
  requireSession,
} from "@/server/http";
import type { ProfileUpdateInput } from "@/types/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/auth/me — met à jour le profil (liste blanche serveur). */
export async function PATCH(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const session = requireSession(request);
    const body = (await readJsonBody(request)) as unknown as ProfileUpdateInput;
    const user = updateProfileUser(session.user.id, body);
    return jsonSuccess({ user });
  } catch (error) {
    return authErrorResponse(error);
  }
}
