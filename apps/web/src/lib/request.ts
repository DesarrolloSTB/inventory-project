import { z } from "zod";
import { HttpError } from "./errors";

/** Validates a JSON text (MON-01). `route()` answers 400 when it fails. */
export function parseJson<T extends z.ZodType>(text: string, schema: T): z.output<T> {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, "The body is not valid JSON");
  }
  return schema.parse(body);
}

/** Reads and validates the JSON body. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  return parseJson(await request.text(), schema);
}

/** Reads and validates the query string. */
export function readQuery<T extends z.ZodType>(request: Request, schema: T): z.output<T> {
  return schema.parse(Object.fromEntries(new URL(request.url).searchParams));
}

const idSchema = z.object({ id: z.uuid("The id is not valid") });

/** Reads the `[id]` of the URL. */
export async function readId(context: { params: Promise<{ id: string }> }): Promise<string> {
  return idSchema.parse(await context.params).id;
}
