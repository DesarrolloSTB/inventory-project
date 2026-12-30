import { prisma } from "@inventory/db";
import type { CategoryInput, CategoryPatch, PageQuery } from "@inventory/schemas";
import { HttpError, isPrismaError } from "@/lib/errors";
import { pageArgs } from "@/lib/paginate";

function writeError(error: unknown, name?: string): unknown {
  if (!isPrismaError(error, "P2002")) return error;
  return new HttpError(409, `A category named ${name} already exists`);
}

export async function listCategories(page: PageQuery) {
  const [rows, total] = await prisma.$transaction([
    prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
      ...pageArgs(page),
    }),
    prisma.category.count(),
  ]);
  const items = rows.map(({ _count, ...category }) => ({ ...category, productCount: _count.products }));
  return { items, ...page, total };
}

export function getCategory(id: string) {
  return prisma.category.findUniqueOrThrow({ where: { id } });
}

export async function createCategory(data: CategoryInput) {
  try {
    return await prisma.category.create({ data });
  } catch (error) {
    throw writeError(error, data.name);
  }
}

export async function updateCategory(id: string, data: CategoryPatch) {
  try {
    return await prisma.category.update({ where: { id }, data });
  } catch (error) {
    throw writeError(error, data.name);
  }
}

export async function deleteCategory(id: string) {
  try {
    await prisma.category.delete({ where: { id } });
  } catch (error) {
    if (isPrismaError(error, "P2003")) throw new HttpError(409, "The category has products");
    throw error;
  }
}
