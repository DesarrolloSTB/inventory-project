import { prisma, type Movement } from "@inventory/db";
import type { SupplierDelivery } from "@inventory/schemas";
import { requiredEnv } from "@/lib/env";
import { HttpError, isPrismaError } from "@/lib/errors";
import { createMovement } from "@/modules/movements/server";

/** The supplier can send an event twice: same data is a retry, other data is an error. */
function checkSameData(movement: Movement, { productId, quantity }: SupplierDelivery) {
  if (movement.productId !== productId || movement.quantity !== quantity) {
    throw new HttpError(409, "The event already exists with other data");
  }
}

async function registerDelivery({ eventId, productId, quantity }: SupplierDelivery) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new HttpError(404, "Product not found");
  if (product.supplierId !== requiredEnv("SUPPLIER_WEBHOOK_SUPPLIER_ID")) {
    throw new HttpError(403, "The product belongs to another supplier");
  }
  const email = requiredEnv("SUPPLIER_WEBHOOK_USER_EMAIL");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`The webhook user ${email} does not exist: run the seed`); // 500, our mistake
  const input = { productId, type: "IN", quantity, reason: "Supplier delivery" } as const;
  return createMovement(input, user.id, eventId);
}

/** Turns a confirmed delivery into one IN movement, even if the event arrives many times. */
export async function receiveDelivery(delivery: SupplierDelivery) {
  let created = false;
  let movement = await prisma.movement.findUnique({ where: { externalId: delivery.eventId } });
  if (!movement) {
    try {
      movement = await registerDelivery(delivery);
      created = true;
    } catch (error) {
      // Two copies arrived together: externalId is unique, so only one was saved.
      if (!isPrismaError(error, "P2002")) throw error;
      movement = await prisma.movement.findUniqueOrThrow({ where: { externalId: delivery.eventId } });
    }
  }
  checkSameData(movement, delivery);

  const { stock } = await prisma.product.findUniqueOrThrow({ where: { id: delivery.productId } });
  return { created, movementId: movement.id, stock };
}
