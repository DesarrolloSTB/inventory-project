import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { createSocketToken } from "@/lib/realtime";

/** The browser asks for a new token each time it connects to the realtime service. */
export const GET = route(async () => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json({ token: createSocketToken() }, { headers: { "Cache-Control": "no-store" } });
});
