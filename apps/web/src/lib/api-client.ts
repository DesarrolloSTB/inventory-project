import { apiErrorSchema, type FieldErrors } from "@inventory/schemas";

/** Error thrown for any non-2xx REST answer, with the body defined in openapi.yaml. */
export class ApiError extends Error {
  readonly status: number;
  readonly requestId?: string;
  readonly fieldErrors?: FieldErrors;

  constructor(
    status: number,
    message: string,
    options: { requestId?: string; fieldErrors?: FieldErrors } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.requestId = options.requestId;
    this.fieldErrors = options.fieldErrors;
  }
}

/** Reads JSON from a Route Handler. Throws `ApiError` like `sendJson`. */
export async function getJson<T>(url: string, fetchFn: typeof fetch = fetch): Promise<T> {
  return readAnswer<T>(await fetchFn(url));
}

/**
 * Sends JSON to a Route Handler and returns the parsed answer.
 * Throws `ApiError` with the server message and field errors (400/409, MON-01).
 */
export async function sendJson<T>(
  url: string,
  body: unknown,
  init: { method?: "POST" | "PATCH" | "PUT"; fetchFn?: typeof fetch } = {},
): Promise<T> {
  const { method = "POST", fetchFn = fetch } = init;
  const response = await fetchFn(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return readAnswer<T>(response);
}

/** Deletes a record. The API answers 204 without a body, or 409 when other records use it. */
export async function deleteResource(url: string, fetchFn: typeof fetch = fetch): Promise<void> {
  await readAnswer(await fetchFn(url, { method: "DELETE" }));
}

async function readAnswer<T>(response: Response): Promise<T> {
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(data);
    if (parsed.success) {
      throw new ApiError(response.status, parsed.data.error, {
        requestId: parsed.data.requestId,
        fieldErrors: parsed.data.fieldErrors,
      });
    }
    throw new ApiError(response.status, `Request failed with status ${response.status}`);
  }

  return data as T;
}
