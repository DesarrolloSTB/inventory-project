"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { categoryInputSchema, type Category, type CategoryInput } from "@inventory/schemas";
import { Button, Input, toast } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { applyServerErrors } from "@/lib/forms/server-errors";
import { useSaveCategory } from "./api";

type CategoryFormProps = {
  /** The category to edit. Without it, the form creates one. */
  category?: Category;
  onSaved: () => void;
  onCancel: () => void;
};

/** Category form (RF-03, ADR-0006). A repeated name (409) is shown next to the field. */
export function CategoryForm({ category, onSaved, onCancel }: CategoryFormProps) {
  const save = useSaveCategory();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: { name: category?.name ?? "" },
  });

  const onSubmit = handleSubmit(async (data) => {
    try {
      const saved = await save.mutateAsync({ id: category?.id, data });
      toast.success(`Category ${saved.name} saved`);
      onSaved();
    } catch (error) {
      const message = applyServerErrors(error, {
        fields: ["name"],
        conflictField: "name",
        setFieldError: (field, text) => setError(field, { type: "server", message: text }),
        setRootError: (text) => setError("root.server", { type: "server", message: text }),
      });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-busy={isSubmitting}>
      <FormRootError message={errors.root?.server?.message} />

      <FormField id="category-name" label="Name" required error={errors.name?.message}>
        <Input
          {...fieldA11y("category-name", { error: errors.name?.message, required: true })}
          {...register("name")}
          placeholder="Electronics"
        />
      </FormField>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save category"}
        </Button>
      </div>
    </form>
  );
}
