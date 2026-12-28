import { prisma } from "@inventory/db";
import type { PageQuery, SupplierInput, SupplierPatch } from "@inventory/schemas";
import { HttpError, isPrismaError } from "@/lib/errors";
import { pageArgs } from "@/lib/paginate";

export { receiveDelivery } from "./deliveries";

export async function listSuppliers(page: PageQuery) {
  const [items, total] = await prisma.$transaction([
    // Two suppliers can share a name, so the id keeps the pages stable.
    prisma.supplier.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], ...pageArgs(page) }),
    prisma.supplier.count(),
  ]);
  return { items, ...page, total };
}

export function getSupplier(id: string) {
  return prisma.supplier.findUniqueOrThrow({ where: { id } });
}

export function createSupplier(data: SupplierInput) {
  return prisma.supplier.create({ data });
}

export function updateSupplier(id: string, data: SupplierPatch) {
  return prisma.supplier.update({ where: { id }, data });
}

export async function deleteSupplier(id: string) {
  try {
    await prisma.supplier.delete({ where: { id } });
  } catch (error) {
    if (isPrismaError(error, "P2003")) throw new HttpError(409, "The supplier has products");
    throw error;
  }
}
