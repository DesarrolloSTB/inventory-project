import { createYoga, type Plugin } from "graphql-yoga";
import { requireRole, type SessionUser } from "@/lib/authz";
import { toGraphQLError } from "@/lib/graphql-error";
import { schema } from "./schema";

const isDevelopment = process.env.NODE_ENV === "development";

/** Runs before the query is read, so without a session the answer says nothing about the schema. */
const session: Plugin<object, { user: SessionUser }> = {
  async onParams({ context }) {
    context.user = await requireRole("ADMIN", "OPERATOR");
  },
};

/** `maskError` does not see syntax and validation errors, so this completes them. */
const completeErrors: Plugin = {
  onExecutionResult({ result }) {
    if (!result || !("errors" in result) || !result.errors) return;
    result.errors = result.errors.map((error) =>
      error.extensions?.requestId ? error : toGraphQLError(error),
    );
  },
};

const yoga = createYoga<{ user: SessionUser }>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  graphiql: isDevelopment,
  landingPage: false,
  cors: false, // only our own pages call it
  multipart: false,
  logging: false, // toGraphQLError writes the log
  maskedErrors: { maskError: toGraphQLError },
  plugins: [session, completeErrors],
});

export const POST = (request: Request) => yoga.fetch(request);

/** GraphiQL, the test page. It only exists in development. */
export const GET = (request: Request) =>
  isDevelopment ? yoga.fetch(request) : new Response(null, { status: 405, headers: { Allow: "POST" } });
