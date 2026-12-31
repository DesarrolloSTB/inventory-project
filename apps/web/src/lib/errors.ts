import { Prisma } from "@inventory/db";
import { toFieldErrors, type ApiErrorBody, type FieldErrors } from "@inventory/schemas";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";

/** Error with a message that is safe to show to the user (MON-06). */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** Prisma code: P2002 duplicate, P2003 broken reference, P2025 record not found. */
export function isPrismaError(error: unknown, code: "P2002" | "P2003" | "P2025") {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** Any failure as a status and a safe message. REST and GraphQL share it. */
export function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (error instanceof z.ZodError) {
    return new HttpError(400, "Validation failed", toFieldErrors(error));
  }
  if (isPrismaError(error, "P2025")) return new HttpError(404, "Not found");
  return new HttpError(500, "Internal server error");
}

/**
 * Wraps a Route Handler, so every failure answers `{ error, requestId }`
 * (openapi.yaml). Unexpected errors go to the log with the same requestId;
 * their message and stack never reach the client.
 */
export function route<Context>(handler: (request: Request, context: Context) => Promise<Response>) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      unstable_rethrow(error); // Next.js uses some errors as internal signals
      const requestId = crypto.randomUUID();
      const { status, message, fieldErrors } = toHttpError(error);
      if (status >= 500) console.error(`[${requestId}]`, error);
      const body: ApiErrorBody = { error: message, requestId, fieldErrors };
      return Response.json(body, { status });
    }
  };
}
