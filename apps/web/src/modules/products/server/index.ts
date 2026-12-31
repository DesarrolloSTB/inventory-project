import { cacheLife, cacheTag } from "next/cache";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { Prisma, prisma } from "@inventory/db";
import type { PageQuery, ProductInput, ProductPatch, ProductQuery } from "@inventory/schemas";
import { HttpError, isPrismaError } from "@/lib/errors";
import { pageArgs } from "@/lib/paginate";

/** The contract sends the price as text with 2 decimals, never as a float. */
function withPrice<T extends { price: Prisma.Decimal }>(product: T) {
  return { ...product, price: product.price.toFixed(2) };
}

function writeError(error: unknown, sku?: string): unknown {
  if (isPrismaError(error, "P2002")) {
    return new HttpError(409, `A product with SKU ${sku} already exists`);
  }
  if (isPrismaError(error, "P2003")) return new HttpError(404, "Category or supplier not found");
  return error;
}

function textFilter(q?: string): Prisma.ProductWhereInput {
  const text = q?.replace(/[\\%_]/g, "\\$&"); // % and _ are wildcards in SQL; here they are text
  if (!text) return {};
  return {
    OR: [
      { name: { contains: text, mode: "insensitive" } },
      { sku: { contains: text, mode: "insensitive" } },
    ],
  };
}

export async function listProducts({ q, categoryId, lowStock, ...page }: ProductQuery) {
  const where: Prisma.ProductWhereInput = {
    categoryId,
    ...(lowStock && { stock: { lte: prisma.product.fields.minStock } }),
    ...textFilter(q),
  };
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({ where, orderBy: { sku: "asc" }, ...pageArgs(page) }),
    prisma.product.count({ where }),
  ]);
  return { items: items.map(withPrice), ...page, total };
}

/** Active products with public fields only (ADR-0007): no supplier, no minimum stock. */
export async function listPublicProducts({ q, ...page }: PageQuery & { q?: string }) {
  const where: Prisma.ProductWhereInput = { active: true, ...textFilter(q) };
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      select: { id: true, sku: true, name: true, price: true, stock: true },
      orderBy: { sku: "asc" },
      ...pageArgs(page),
    }),
    prisma.product.count({ where }),
  ]);
  return { items: items.map(withPrice), ...page, total };
}

/**
 * Products of `/catalog` (ISR, ADR-0007). The answer is saved for 60 seconds, or
 * until a Route Handler calls `revalidateTag("products", "max")`.
 *
 * The build also calls it. Without a database there (CI, for example) the page
 * starts with no products and the first visits fill it. After the build an error
 * is thrown, so Next.js keeps the last good page.
 */
export async function getCatalog() {
  "use cache";
  cacheTag("products");
  const generatedAt = new Date().toISOString();

  try {
    const products = await listPublicProducts({ page: 1, pageSize: 100 });
    cacheLife({ revalidate: 60 });
    return { products, generatedAt };
  } catch (error) {
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error;
    console.warn("/catalog: the build cannot read the database, so the page starts without products");
    cacheLife({ revalidate: 1 });
    return { products: null, generatedAt };
  }
}

/** Active products to choose from in the movement form. */
export function listProductOptions() {
  return prisma.product.findMany({
    where: { active: true },
    select: { id: true, sku: true, name: true, stock: true },
    orderBy: { sku: "asc" },
  });
}

export async function getProduct(id: string) {
  return withPrice(await prisma.product.findUniqueOrThrow({ where: { id } }));
}

export async function createProduct(data: ProductInput) {
  try {
    return withPrice(await prisma.product.create({ data }));
  } catch (error) {
    throw writeError(error, data.sku);
  }
}

/** Never changes the stock: only movements do. */
export async function updateProduct(id: string, data: ProductPatch) {
  try {
    return withPrice(await prisma.product.update({ where: { id }, data }));
  } catch (error) {
    throw writeError(error, data.sku);
  }
}

export async function deleteProduct(id: string) {
  try {
    await prisma.product.delete({ where: { id } });
  } catch (error) {
    if (isPrismaError(error, "P2003")) {
      throw new HttpError(409, "The product has stock movements. Deactivate it instead.");
    }
    throw error;
  }
}
