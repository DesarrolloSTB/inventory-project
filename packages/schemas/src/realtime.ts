import { z } from "zod";
import { movementTypeSchema } from "./movement";

/** Sent after every saved movement (docs/api-contracts/websocket-events.md). */
export const movementCreatedEventSchema = z.strictObject({
  type: z.literal("movement.created"),
  occurredAt: z.iso.datetime(),
  data: z.strictObject({
    movementId: z.uuid(),
    productId: z.uuid(),
    movementType: movementTypeSchema,
    quantity: z.int().min(1),
    stock: z.int().min(0),
  }),
});

/** Sent only when a movement takes the stock from above the minimum to the minimum or below. */
export const stockLowEventSchema = z.strictObject({
  type: z.literal("stock.low"),
  occurredAt: z.iso.datetime(),
  data: z.strictObject({
    productId: z.uuid(),
    sku: z.string(),
    name: z.string(),
    stock: z.int().min(0),
    minStock: z.int().min(0),
  }),
});

export const realtimeEventSchema = z.discriminatedUnion("type", [movementCreatedEventSchema, stockLowEventSchema]);

/** Body of `POST /events` of apps/realtime: the events of one movement, in order. */
export const realtimeEventsSchema = z.array(realtimeEventSchema).min(1).max(10);

export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;

/** Socket.IO listeners of the browser: the name of the event is its `type`. */
export type RealtimeListeners = {
  [Type in RealtimeEvent["type"]]: (event: Extract<RealtimeEvent, { type: Type }>) => void;
};
