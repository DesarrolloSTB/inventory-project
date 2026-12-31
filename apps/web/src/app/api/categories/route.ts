import { categoryInputSchema, pageQuerySchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readQuery } from "@/lib/request";
import { createCategory, listCategories } from "@/modules/categories/server";

export const GET = route(async (request) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await listCategories(readQuery(request, pageQuerySchema)));
});

export const POST = route(async (request) => {
  await requireRole("ADMIN");
  const category = await createCategory(await readBody(request, categoryInputSchema));
  return Response.json(category, { status: 201 });
});
