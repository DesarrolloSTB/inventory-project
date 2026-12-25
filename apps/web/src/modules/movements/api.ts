import type { MovementInput } from "@inventory/schemas";
import { sendJson } from "../../lib/api-client";

export type Movement = MovementInput & {
  id: string;
  userId: string;
  createdAt: string;
};

/** `POST /api/movements`. Answers 409 when an OUT is larger than the stock. */
export function createMovement(input: MovementInput) {
  return sendJson<Movement>("/api/movements", input);
}
