import type { Role } from "@inventory/db";
import { HttpError } from "./errors";

export type SessionUser = { id: string; role: Role };

/**
 * Returns the signed-in user, or throws 401 (no session) or 403 (other role).
 *
 * TODO(IP-37): read the Auth.js session. Until then nobody has a session, so
 * the private endpoints are closed: they always answer 401.
 */
export async function requireRole(...roles: [Role, ...Role[]]): Promise<SessionUser> {
  void roles;
  throw new HttpError(401, "Sign in to continue");
}
