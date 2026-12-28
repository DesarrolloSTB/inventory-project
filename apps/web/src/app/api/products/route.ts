import { revalidateTag } from "next/cache";
import { productInputSchema, productQuerySchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody, readQuery } from "@/lib/request";
import { createProduct, listProducts } from "@/modules/products/server";

export const GET = route(async (request) => {
  await requireRole("ADMIN", "OPERATOR");
  return Response.json(await listProducts(readQuery(request, productQuerySchema)));
});

export const POST = route(async (request) => {
  await requireRole("ADMIN");
  const product = await createProduct(await readBody(request, productInputSchema));
  revalidateTag("products", "max"); // the catalog is cached (ADR-0007)
  return Response.json(product, { status: 201 });
});
