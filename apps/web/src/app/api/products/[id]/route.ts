import { revalidateTag } from "next/cache";
import { productPatchSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readId } from "@/lib/request";
import { deleteProduct, getProduct, updateProduct } from "@/modules/products/server";

type Context = RouteContext<"/api/products/[id]">;

export const GET = route(async (_request, context: Context) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await getProduct(await readId(context)));
});

export const PATCH = route(async (request, context: Context) => {
  await requireRole("ADMIN");
  const id = await readId(context);
  const product = await updateProduct(id, await readBody(request, productPatchSchema));
  revalidateTag("products", "max"); // the catalog is cached (ADR-0007)
  return Response.json(product);
});

export const DELETE = route(async (_request, context: Context) => {
  await requireRole("ADMIN");
  await deleteProduct(await readId(context));
  revalidateTag("products", "max"); // the catalog is cached (ADR-0007)
  return new Response(null, { status: 204 });
});
