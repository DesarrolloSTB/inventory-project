import type { z } from "zod";

/** `minProperties: 1` of the Patch bodies in openapi.yaml. */
export function atLeastOneField<T extends z.ZodType<object>>(schema: T) {
  return schema.refine((value) => Object.keys(value).length > 0, {
    message: "Send at least one field to update",
  });
}
