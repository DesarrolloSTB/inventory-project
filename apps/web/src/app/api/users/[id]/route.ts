import { userPatchSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readId } from "@/lib/request";
import { deleteUser, getUser, updateUser } from "@/modules/auth/server";

type Context = RouteContext<"/api/users/[id]">;

export const GET = route(async (_request, context: Context) => {
  await requireRole("ADMIN");
  return Response.json(await getUser(await readId(context)));
});

export const PATCH = route(async (request, context: Context) => {
  const admin = await requireRole("ADMIN");
  const id = await readId(context);
  return Response.json(await updateUser(id, await readBody(request, userPatchSchema), admin.id));
});

export const DELETE = route(async (_request, context: Context) => {
  const admin = await requireRole("ADMIN");
  await deleteUser(await readId(context), admin.id);
  return new Response(null, { status: 204 });
});
