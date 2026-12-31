import { revalidateTag } from "next/cache";
import { supplierDeliverySchema } from "@inventory/schemas";
import { requiredEnv } from "@/lib/env";
import { HttpError, route } from "@/lib/errors";
import { parseJson } from "@/lib/request";
import { isValidSignature } from "@/lib/webhook-signature";
import { receiveDelivery } from "@/modules/suppliers/server";

/** Supplier webhook (docs/api-contracts/webhook-supplier.md). The signature replaces the session. */
export const POST = route(async (request) => {
  const body = Buffer.from(await request.arrayBuffer()); // the signature covers the exact bytes
  if (!isValidSignature(requiredEnv("SUPPLIER_WEBHOOK_SECRET"), request.headers, body)) {
    throw new HttpError(401, "Invalid signature");
  }

  const delivery = parseJson(body.toString("utf8"), supplierDeliverySchema);
  const { created, ...result } = await receiveDelivery(delivery);
  if (created) revalidateTag("products", "max"); // the catalog shows the stock (ADR-0007)
  return Response.json(result, { status: created ? 201 : 200 });
});
