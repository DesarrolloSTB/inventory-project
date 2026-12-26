import { aiSearchInputSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody } from "@/lib/request";
import { searchFilters } from "@/modules/ai/server";

/** Turns a phrase into the filters of `GET /api/products` (docs/design/ai-interface.md). */
export const POST = route(async (request) => {
  await requireRole("ADMIN", "OPERATOR");
  const { text } = await readBody(request, aiSearchInputSchema);
  return Response.json(await searchFilters(text));
});
