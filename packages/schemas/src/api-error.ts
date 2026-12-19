import { z } from "zod";

/** REST error body (`Error` in openapi.yaml): `{ error, requestId, fieldErrors? }`. */
export const apiErrorSchema = z.object({
  error: z.string(),
  requestId: z.string(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
export type FieldErrors = Record<string, string[]>;

/**
 * Field messages for a 400 response, keyed by field name.
 * Route Handlers (IP-38) use it after `schema.safeParse(body)` fails, so the
 * form can show each message next to its field.
 */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}
