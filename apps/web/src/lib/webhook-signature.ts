import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AGE_SECONDS = 300;

/** HMAC-SHA256 of `timestamp + "." + body`. */
export function sign(secret: string, timestamp: string, body: Uint8Array): Buffer {
  return createHmac("sha256", secret).update(`${timestamp}.`).update(body).digest();
}

/**
 * Checks that the event comes from the supplier and is recent
 * (docs/api-contracts/webhook-supplier.md). The timestamp is part of the
 * signature, so an old event cannot be sent again with a new time.
 */
export function isValidSignature(
  secret: string,
  headers: Headers,
  body: Uint8Array,
  nowSeconds = Date.now() / 1000,
): boolean {
  const timestamp = headers.get("X-Webhook-Timestamp") ?? "";
  const signature = headers.get("X-Webhook-Signature") ?? "";
  if (!/^\d+$/.test(timestamp) || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > MAX_AGE_SECONDS) return false;
  // Takes the same time for every wrong signature, so nobody can guess it byte by byte.
  return timingSafeEqual(sign(secret, timestamp, body), Buffer.from(signature, "hex"));
}
