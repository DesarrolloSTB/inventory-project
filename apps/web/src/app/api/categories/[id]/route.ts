import { categoryPatchSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readId } from "@/lib/request";
import { deleteCategory, getCategory, updateCategory } from "@/modules/categories/server";

type Context = RouteContext<"/api/categories/[id]">;

export const GET = route(async (_request, context: Context) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await getCategory(await readId(context)));
});

export const PATCH = route(async (request, context: Context) => {
  await requireRole("ADMIN");
  const id = await readId(context);
  const category = await updateCategory(id, await readBody(request, categoryPatchSchema));
  return Response.json(category);
});

export const DELETE = route(async (_request, context: Context) => {
  await requireRole("ADMIN");
  await deleteCategory(await readId(context));
  return new Response(null, { status: 204 });
});
