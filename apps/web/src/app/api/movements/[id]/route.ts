import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readId } from "@/lib/request";
import { getMovement } from "@/modules/movements/server";

export const GET = route(async (_request, context: RouteContext<"/api/movements/[id]">) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await getMovement(await readId(context)));
});
