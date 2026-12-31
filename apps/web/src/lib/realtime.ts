import { createHmac } from "node:crypto";
import { after } from "next/server";
import type { Movement, Product } from "@inventory/db";
import type { RealtimeEvent } from "@inventory/schemas";
import { requiredEnv } from "./env";

const TIMEOUT_MS = 5000;
const TOKEN_SECONDS = 60;

type SavedMovement = Pick<Movement, "id" | "productId" | "type" | "quantity" | "createdAt">;
/** The product after the movement. */
type ChangedProduct = Pick<Product, "sku" | "name" | "stock" | "minStock">;

/** The messages of docs/api-contracts/websocket-events.md for one movement. */
export function movementEvents(movement: SavedMovement, product: ChangedProduct): RealtimeEvent[] {
  const { id: movementId, productId, type: movementType, quantity } = movement;
  const { sku, name, stock, minStock } = product;
  const occurredAt = movement.createdAt.toISOString();

  const events: RealtimeEvent[] = [
    { type: "movement.created", occurredAt, data: { movementId, productId, movementType, quantity, stock } },
  ];
  const previousStock = movementType === "OUT" ? stock + quantity : stock - quantity;
  if (previousStock > minStock && stock <= minStock) {
    events.push({ type: "stock.low", occurredAt, data: { productId, sku, name, stock, minStock } });
  }
  return events;
}

/** The movement is already saved, so a failure here only goes to the log. */
export async function sendEvents(events: RealtimeEvent[]): Promise<void> {
  const url = process.env.REALTIME_URL;
  if (!url) return; // without the service the app works, but nothing refreshes by itself
  try {
    const response = await fetch(new URL("/events", url), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${requiredEnv("REALTIME_INTERNAL_SECRET")}`,
      },
      body: JSON.stringify(events),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`the service answered ${response.status}`);
  } catch (error) {
    console.warn("Realtime events not sent:", error instanceof Error ? error.message : error);
  }
}

/** Tells the connected browsers about a saved movement, after the user gets the answer. */
export function notifyMovement(movement: SavedMovement, product: ChangedProduct): void {
  after(() => sendEvents(movementEvents(movement, product)));
}

/**
 * Short token that lets a signed-in browser open the socket. The session cookie
 * is not enough: in the cloud the service has another domain and does not get it.
 */
export function createSocketToken(now = Date.now()): string {
  const expiresAt = Math.floor(now / 1000) + TOKEN_SECONDS;
  const signature = createHmac("sha256", requiredEnv("REALTIME_INTERNAL_SECRET"))
    .update(`socket.${expiresAt}`)
    .digest("hex");
  return `${expiresAt}.${signature}`;
}
