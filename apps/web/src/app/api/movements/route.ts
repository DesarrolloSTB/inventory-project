import { revalidateTag } from "next/cache";
import { movementInputSchema, pageQuerySchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readQuery } from "@/lib/request";
import { createMovement, listMovements } from "@/modules/movements/server";

export const GET = route(async (request) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await listMovements(readQuery(request, pageQuerySchema)));
});

export const POST = route(async (request) => {
  const user = await requireRole("ADMIN", "OPERATOR");
  const movement = await createMovement(await readBody(request, movementInputSchema), user.id);
  revalidateTag("products", "max"); // the catalog shows the stock (ADR-0007)
  return Response.json(movement, { status: 201 });
});
