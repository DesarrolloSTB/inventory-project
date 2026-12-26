import { prisma } from "@inventory/db";
import { MAX_INTEGER, type MovementInput, type PageQuery } from "@inventory/schemas";
import { HttpError } from "@/lib/errors";
import { pageArgs } from "@/lib/paginate";
import { notifyMovement } from "@/lib/realtime";

/** The history, newest first, with the names of the product and the user (only the name: OPERATOR reads it too). */
export async function listMovements(page: PageQuery) {
  const [items, total] = await prisma.$transaction([
    prisma.movement.findMany({
      include: { product: { select: { sku: true, name: true } }, user: { select: { name: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...pageArgs(page),
    }),
    prisma.movement.count(),
  ]);
  return { items, ...page, total };
}

export function getMovement(id: string) {
  return prisma.movement.findUniqueOrThrow({ where: { id } });
}

/**
 * Changes the stock and saves the movement in one transaction ("Atomic stock
 * rule" in docs/architecture/data-model.md). The stock is checked inside the
 * UPDATE, so two exits at the same time cannot leave it negative.
 * `externalId` is the event of a webhook; a repeated one fails and changes nothing.
 * After the commit it tells the connected browsers (RF-07).
 */
export async function createMovement(input: MovementInput, userId: string, externalId?: string) {
  const { productId, type, quantity } = input;
  const { movement, product } = await prisma.$transaction(async (tx) => {
    const { count } = await tx.product.updateMany({
      where: {
        id: productId,
        active: true,
        stock: type === "OUT" ? { gte: quantity } : { lte: MAX_INTEGER - quantity },
      },
      data: { stock: type === "OUT" ? { decrement: quantity } : { increment: quantity } },
    });

    if (count === 0) {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new HttpError(404, "Product not found", { productId: ["Product not found"] });
      }
      if (!product.active) throw new HttpError(409, "The product is not active");
      if (type === "IN") throw new HttpError(409, "The stock would be too large");
      throw new HttpError(409, `Not enough stock: ${product.stock} available`);
    }
    const movement = await tx.movement.create({ data: { ...input, userId, externalId } });
    // The UPDATE locked the row, so this is the stock that this movement left.
    const product = await tx.product.findUniqueOrThrow({ where: { id: productId } });
    return { movement, product };
  });
  notifyMovement(movement, product);
  return movement;
}
