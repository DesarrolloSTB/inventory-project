"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { productInputSchema, type ProductInput } from "@inventory/schemas";
import { Button, Input, toast } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { OptionSelect, type Option } from "@/components/forms/option-select";
import { applyServerErrors } from "@/lib/forms/server-errors";
import { useCreateProduct, type Product } from "../api";

const FIELDS = ["sku", "name", "price", "minStock", "categoryId", "supplierId"] as const;

const EMPTY: ProductInput = {
  sku: "",
  name: "",
  price: "",
  minStock: 0,
  categoryId: "",
  supplierId: "",
};

type ProductFormProps = {
  categories: readonly Option[];
  suppliers: readonly Option[];
  /** Values of the product being edited; empty for a new product. */
  defaultValues?: Partial<ProductInput>;
  /** Sends the values to the API. Creates a product by default. */
  submit?: (values: ProductInput) => Promise<Product>;
  submitLabel?: string;
  onSaved?: (product: Product) => void;
  /** Shows a Cancel button, e.g. to close the dialog. */
  onCancel?: () => void;
};

/**
 * Product create/edit form (RF-04, ADR-0006): React Hook Form + the shared Zod
 * schema. The server runs the same schema and its 400/409 errors are shown
 * next to the fields.
 */
export function ProductForm({
  categories,
  suppliers,
  defaultValues,
  submit,
  submitLabel = "Save product",
  onSaved,
  onCancel,
}: ProductFormProps) {
  const createMutation = useCreateProduct();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductInput>({
    resolver: zodResolver(productInputSchema),
    defaultValues: { ...EMPTY, ...defaultValues },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const product = await (submit ?? createMutation.mutateAsync)(values);
      toast.success(`Product ${product.sku} saved`);
      reset(defaultValues ? values : EMPTY);
      onSaved?.(product);
    } catch (error) {
      const message = applyServerErrors(error, {
        fields: FIELDS,
        conflictField: "sku",
        setFieldError: (field, msg) => setError(field, { type: "server", message: msg }),
        setRootError: (msg) => setError("root.server", { type: "server", message: msg }),
      });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-busy={isSubmitting}>
      <FormRootError message={errors.root?.server?.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="product-sku" label="SKU" required error={errors.sku?.message}>
          <Input
            {...fieldA11y("product-sku", { error: errors.sku?.message, required: true })}
            {...register("sku")}
            autoComplete="off"
            placeholder="SKU-001"
          />
        </FormField>

        <FormField id="product-name" label="Name" required error={errors.name?.message}>
          <Input
            {...fieldA11y("product-name", { error: errors.name?.message, required: true })}
            {...register("name")}
            placeholder="USB-C cable"
          />
        </FormField>

        <FormField
          id="product-category"
          label="Category"
          required
          error={errors.categoryId?.message}
        >
          <OptionSelect
            name="categoryId"
            control={control}
            options={categories}
            placeholder="Select a category"
            a11y={fieldA11y("product-category", {
              error: errors.categoryId?.message,
              required: true,
            })}
          />
        </FormField>

        <FormField
          id="product-supplier"
          label="Supplier"
          required
          error={errors.supplierId?.message}
        >
          <OptionSelect
            name="supplierId"
            control={control}
            options={suppliers}
            placeholder="Select a supplier"
            a11y={fieldA11y("product-supplier", {
              error: errors.supplierId?.message,
              required: true,
            })}
          />
        </FormField>

        <FormField
          id="product-price"
          label="Price (USD)"
          required
          error={errors.price?.message}
          hint="Up to 2 decimals, e.g. 12.50"
        >
          <Input
            {...fieldA11y("product-price", {
              error: errors.price?.message,
              hint: true,
              required: true,
            })}
            {...register("price")}
            inputMode="decimal"
            placeholder="0.00"
          />
        </FormField>

        <FormField
          id="product-min-stock"
          label="Minimum stock"
          error={errors.minStock?.message}
          hint="Shows LOW STOCK below this number"
        >
          <Input
            {...fieldA11y("product-min-stock", { error: errors.minStock?.message, hint: true })}
            {...register("minStock", { valueAsNumber: true })}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
          />
        </FormField>
      </div>

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
