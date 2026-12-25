import { pageQuerySchema, supplierInputSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readQuery } from "@/lib/request";
import { createSupplier, listSuppliers } from "@/modules/suppliers/server";

export const GET = route(async (request) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await listSuppliers(readQuery(request, pageQuerySchema)));
});

export const POST = route(async (request) => {
  await requireRole("ADMIN");
  const supplier = await createSupplier(await readBody(request, supplierInputSchema));
  return Response.json(supplier, { status: 201 });
});
