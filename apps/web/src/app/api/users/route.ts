import { pageQuerySchema, userInputSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readQuery } from "@/lib/request";
import { createUser, listUsers } from "@/modules/auth/server";

export const GET = route(async (request) => {
  await requireRole("ADMIN");
  return Response.json(await listUsers(readQuery(request, pageQuerySchema)));
});

export const POST = route(async (request) => {
  await requireRole("ADMIN");
  const user = await createUser(await readBody(request, userInputSchema));
  return Response.json(user, { status: 201 });
});
