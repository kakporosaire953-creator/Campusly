import { requestTeacherActivationUser } from "@/server/auth";
import {
  authErrorResponse,
  forbiddenOriginResponse,
  jsonSuccess,
  mutatingOriginOk,
  readJsonBody,
  requireSession,
} from "@/server/http";
import type { TeacherActivationInput } from "@/types/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/teacher-activation — demande « pending », validation par le secrétariat. */
export async function POST(request: Request) {
  if (!mutatingOriginOk(request)) return forbiddenOriginResponse();
  try {
    const session = requireSession(request);
    const body = (await readJsonBody(request)) as unknown as TeacherActivationInput;
    const result = requestTeacherActivationUser(session.user.id, body);
    return jsonSuccess(result);
  } catch (error) {
    return authErrorResponse(error);
  }
}
