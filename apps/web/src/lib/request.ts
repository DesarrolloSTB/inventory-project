import { z } from "zod";
import { HttpError } from "./errors";

/** Reads and validates the JSON body (MON-01). `route()` answers 400 when it fails. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  const body: unknown = await request.json().catch(() => {
    throw new HttpError(400, "The body is not valid JSON");
  });
  return schema.parse(body);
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
