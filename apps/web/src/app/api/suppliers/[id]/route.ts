import { supplierPatchSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readId } from "@/lib/request";
import { deleteSupplier, getSupplier, updateSupplier } from "@/modules/suppliers/server";

type Context = RouteContext<"/api/suppliers/[id]">;

export const GET = route(async (_request, context: Context) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await getSupplier(await readId(context)));
});

export const PATCH = route(async (request, context: Context) => {
  await requireRole("ADMIN");
  const id = await readId(context);
  const supplier = await updateSupplier(id, await readBody(request, supplierPatchSchema));
  return Response.json(supplier);
});

export const DELETE = route(async (_request, context: Context) => {
  await requireRole("ADMIN");
  await deleteSupplier(await readId(context));
  return new Response(null, { status: 204 });
});
