import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Compares in constant time, so the answer time says nothing about the secret. */
function isEqual(a: string, b: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** `Authorization: Bearer <REALTIME_INTERNAL_SECRET>`: only the web server has it. */
export function isInternalRequest(secret: string, authorization = ""): boolean {
  return isEqual(authorization, `Bearer ${secret}`);
}

/**
 * Token of `GET /api/realtime/token` in the web app: `<expiry in Unix seconds>.<signature>`.
 * The web app gives it only to a signed-in user (docs/api-contracts/websocket-events.md).
 */
export function isValidSocketToken(secret: string, token: unknown, now = Date.now()): boolean {
  if (typeof token !== "string") return false;
  const [expiresAt, signature = ""] = token.split(".");
  const expected = createHmac("sha256", secret).update(`socket.${expiresAt}`).digest("hex");
  return isEqual(signature, expected) && Number(expiresAt) * 1000 > now;
}
