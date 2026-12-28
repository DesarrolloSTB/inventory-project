import { ApiError } from "../api-client";
import { errorMessage } from "../error-message";

export type ServerErrorTarget<TField extends string> = {
  /** Fields of the form; field errors for other keys go to the root message. */
  fields: readonly TField[];
  /** Field that shows a 409 message, e.g. `sku` for a duplicate SKU. */
  conflictField?: TField;
  setFieldError: (field: TField, message: string) => void;
  setRootError: (message: string) => void;
};

/**
 * Shows a failed request inside the form (ADR-0006): 400 field errors next to
 * each field, 409 next to `conflictField`, anything else as a form message.
 * Returns the text for the toast.
 */
export function applyServerErrors<TField extends string>(
  error: unknown,
  target: ServerErrorTarget<TField>,
): string {
  if (!(error instanceof ApiError)) {
    const message = errorMessage(error);
    target.setRootError(message);
    return message;
  }

  const known = new Set<string>(target.fields);
  const rootMessages: string[] = [];

  for (const [key, messages] of Object.entries(error.fieldErrors ?? {})) {
    const message = messages[0];
    if (!message) continue;
    if (known.has(key)) {
      target.setFieldError(key as TField, message);
    } else {
      rootMessages.push(message);
    }
  }

  const hasFieldErrors = Object.keys(error.fieldErrors ?? {}).some((key) => known.has(key));

  if (error.status === 409 && target.conflictField && !hasFieldErrors) {
    target.setFieldError(target.conflictField, error.message);
  } else if (rootMessages.length > 0 || !hasFieldErrors) {
    target.setRootError(rootMessages[0] ?? errorMessage(error));
  }

  return errorMessage(error);
}
