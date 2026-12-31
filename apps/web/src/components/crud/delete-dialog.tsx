"use client";

import type { UseMutationResult } from "@tanstack/react-query";
import { toast } from "@inventory/ui";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/error-message";

type DeleteDialogProps = {
  /** The record to delete, or null when the dialog is closed. */
  item: { id: string; name: string } | null;
  mutation: UseMutationResult<void, Error, string>;
  /** What to do when other records use this one (409). */
  conflictMessage: string;
  onClose: () => void;
};

/** Asks before deleting. When the API refuses, the reason stays in the dialog. */
export function DeleteDialog({ item, mutation, conflictMessage, onClose }: DeleteDialogProps) {
  const { error, isPending, mutate, reset } = mutation;

  function close() {
    reset(); // the error of this record must not appear with the next one
    onClose();
  }

  function confirm() {
    if (!item) return;
    mutate(item.id, {
      onSuccess: () => {
        toast.success(`${item.name} deleted`);
        close();
      },
    });
  }

  const isConflict = error instanceof ApiError && error.status === 409;

  return (
    <ConfirmDialog
      open={item !== null}
      title={`Delete ${item?.name ?? ""}?`}
      description="This cannot be undone."
      confirmLabel="Delete"
      pendingLabel="Deleting..."
      pending={isPending}
      error={error ? (isConflict ? conflictMessage : errorMessage(error)) : undefined}
      onConfirm={confirm}
      onCancel={close}
    />
  );
}
