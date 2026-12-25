"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { MOVEMENT_TYPES, movementInputSchema, type MovementInput } from "@inventory/schemas";
import { Button, Input, Label, cn, toast } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { OptionSelect, type Option } from "@/components/forms/option-select";
import { applyServerErrors } from "@/lib/forms/server-errors";
import { createMovement, type Movement } from "../api";

const FIELDS = ["productId", "type", "quantity", "reason"] as const;

const TYPE_LABELS: Record<MovementInput["type"], { title: string; hint: string }> = {
  IN: { title: "IN", hint: "Adds stock" },
  OUT: { title: "OUT", hint: "Removes stock" },
};

type MovementFormValues = Omit<MovementInput, "reason"> & { reason?: string | null };

const EMPTY: MovementFormValues = { productId: "", type: "IN", quantity: 1, reason: "" };

const schemaResolver = zodResolver(movementInputSchema);

/** An empty reason box means "no reason": the API expects the field to be absent, not "". */
const resolver: Resolver<MovementFormValues, unknown, MovementInput> = (values, context, options) =>
  schemaResolver(
    { ...values, reason: values.reason?.trim() ? values.reason : undefined },
    context,
    options,
  );

type MovementFormProps = {
  products: readonly Option[];
  /** Sends the values to the API. Defaults to `createMovement`. */
  submit?: (values: MovementInput) => Promise<Movement>;
  onSaved?: (movement: Movement) => void;
  /** Shows a Cancel button, e.g. to close the dialog. */
  onCancel?: () => void;
};

/**
 * Stock movement form (RF-04, ADR-0006): type IN/OUT, product, quantity and
 * reason. "Not enough stock" is a server rule (409) and is shown next to the
 * quantity.
 */
export function MovementForm({
  products,
  submit = createMovement,
  onSaved,
  onCancel,
}: MovementFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MovementFormValues, unknown, MovementInput>({
    resolver,
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const movement = await submit(values);
      toast.success(
        `${movement.type === "IN" ? "Entry" : "Exit"} of ${movement.quantity} unit(s) registered`,
      );
      reset(EMPTY);
      // The stock changed: in the product list (browser cache) and in the options (server).
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      router.refresh();
      onSaved?.(movement);
    } catch (error) {
      const message = applyServerErrors(error, {
        fields: FIELDS,
        conflictField: "quantity",
        setFieldError: (field, msg) => setError(field, { type: "server", message: msg }),
        setRootError: (msg) => setError("root.server", { type: "server", message: msg }),
      });
      toast.error(message);
    }
  });

  const typeError = errors.type?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-busy={isSubmitting}>
      <FormRootError message={errors.root?.server?.message} />

      <FormField
        id="movement-product"
        label="Product"
        required
        error={errors.productId?.message}
      >
        <OptionSelect
          name="productId"
          control={control}
          options={products}
          placeholder="Select a product"
          a11y={fieldA11y("movement-product", {
            error: errors.productId?.message,
            required: true,
          })}
        />
      </FormField>

      <fieldset
        className="flex flex-col gap-1.5"
        aria-invalid={typeError ? true : undefined}
        aria-describedby={typeError ? "movement-type-error" : undefined}
      >
        <legend className="mb-1.5 text-sm leading-none font-medium">
          Type{" "}
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {MOVEMENT_TYPES.map((type) => (
            <Label
              key={type}
              className={cn(
                "cursor-pointer flex-col items-start gap-0.5 rounded-md border border-input px-3 py-2",
                "has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              )}
            >
              <span className="flex items-center gap-2">
                <input type="radio" value={type} {...register("type")} className="accent-primary" />
                {TYPE_LABELS[type].title}
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                {TYPE_LABELS[type].hint}
              </span>
            </Label>
          ))}
        </div>
        {typeError ? (
          <p id="movement-type-error" className="text-xs text-destructive">
            {typeError}
          </p>
        ) : null}
      </fieldset>

      <FormField
        id="movement-quantity"
        label="Quantity"
        required
        error={errors.quantity?.message}
      >
        <Input
          {...fieldA11y("movement-quantity", { error: errors.quantity?.message, required: true })}
          {...register("quantity", { valueAsNumber: true })}
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
        />
      </FormField>

      <FormField
        id="movement-reason"
        label="Reason"
        error={errors.reason?.message}
        hint="E.g. supplier delivery, sale, damaged item"
      >
        <Input
          {...fieldA11y("movement-reason", { error: errors.reason?.message, hint: true })}
          {...register("reason")}
          maxLength={500}
        />
      </FormField>

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Register movement"}
        </Button>
      </div>
    </form>
  );
}
