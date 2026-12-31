import { ApiError } from "./api-client";

/**
 * Text for the user when a request fails (RF-10). Browser errors and 5xx
 * answers get a fixed text, so internal details never reach the screen.
 */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Could not reach the server. Try again.";
  if (error.status < 500) return error.message;

  const reference = error.requestId ? ` (ref. ${error.requestId})` : "";
  return `The server had a problem. Try again in a moment.${reference}`;
}
