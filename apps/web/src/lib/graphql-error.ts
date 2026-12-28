import { GraphQLError } from "graphql";
import { toHttpError } from "./errors";

const CODES: Record<number, string> = {
  400: "BAD_USER_INPUT",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
};

/**
 * Turns any failure into the error of docs/api-contracts/README.md, with
 * `extensions.code` and `extensions.requestId`. Like `route()` in REST, an
 * unexpected error goes to the log and its message never reaches the client.
 */
export function toGraphQLError(error: unknown): GraphQLError {
  const located = error instanceof GraphQLError ? error : undefined;
  const cause = located?.originalError ?? error;
  const requestId = crypto.randomUUID();

  // Written by the GraphQL library: the query itself is wrong.
  if (cause instanceof GraphQLError) {
    const { code = "BAD_REQUEST", http } = cause.extensions as { code?: string; http?: { status?: number } };
    return new GraphQLError(cause.message, {
      nodes: cause.nodes,
      source: cause.source,
      positions: cause.positions,
      path: located?.path,
      extensions: { code, requestId, http: { status: http?.status ?? 400 } },
    });
  }

  const { status, message, fieldErrors } = toHttpError(cause);
  if (status >= 500) console.error(`[${requestId}]`, cause);
  return new GraphQLError(message, {
    nodes: located?.nodes,
    path: located?.path,
    extensions: {
      code: CODES[status] ?? "INTERNAL_SERVER_ERROR",
      requestId,
      ...(fieldErrors && { fieldErrors }),
      // The contract answers 200 to a role denial; the rest use the status of REST.
      http: { status: status === 403 ? 200 : status },
    },
  });
}
