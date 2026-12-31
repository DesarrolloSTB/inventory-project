import { pageQuerySchema } from "@inventory/schemas";
import { route } from "@/lib/errors";
import { readQuery } from "@/lib/request";
import { listPublicProducts } from "@/modules/products/server";

/** Public catalog products endpoint (ADR-0007): no session, public fields only. */
export const GET = route(async (request) => {
  return Response.json(await listPublicProducts(readQuery(request, pageQuerySchema)));
});
