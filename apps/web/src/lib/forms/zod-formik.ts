import { toFieldErrors } from "@inventory/schemas";
import type { z } from "zod";

/**
 * Connects a Zod schema with the `validate` option of Formik (ADR-0006).
 * Formik wants one message per field; Zod can give several, so the first one wins.
 */
export function zodValidate(schema: z.ZodType) {
  return (values: unknown): Record<string, string> => {
    const result = schema.safeParse(values);
    if (result.success) return {};
    return Object.fromEntries(
      Object.entries(toFieldErrors(result.error)).map(([field, messages]) => [field, messages[0] ?? ""]),
    );
  };
}
