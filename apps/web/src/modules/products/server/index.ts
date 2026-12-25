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

export async function listProducts({ q, categoryId, lowStock, ...page }: ProductQuery) {
  const text = q?.replace(/[\\%_]/g, "\\$&"); // % and _ are wildcards in SQL; here they are text
  const where: Prisma.ProductWhereInput = {
    categoryId,
    ...(lowStock && { stock: { lte: prisma.product.fields.minStock } }),
    ...(text && {
      OR: [
        { name: { contains: text, mode: "insensitive" } },
        { sku: { contains: text, mode: "insensitive" } },
      ],
    }),
  };
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({ where, orderBy: { sku: "asc" }, ...pageArgs(page) }),
    prisma.product.count({ where }),
  ]);
  return { items: items.map(withPrice), ...page, total };
}

/** Active products with public fields only (ADR-0007): no supplier, no minimum stock. */
export async function listPublicProducts(page: PageQuery) {
  const where = { active: true };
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
