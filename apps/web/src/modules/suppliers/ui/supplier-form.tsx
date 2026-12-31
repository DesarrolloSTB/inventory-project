"use client";

import type { FormEvent } from "react";
import { useFormik } from "formik";
import { supplierInputSchema, type Supplier, type SupplierInput } from "@inventory/schemas";
import { Button, Input, toast } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { applyServerErrors } from "@/lib/forms/server-errors";
import { zodValidate } from "@/lib/forms/zod-formik";
import { useSaveSupplier } from "./api";

const FIELDS = ["name", "ruc", "email", "phone"] as const;
type FormValues = Record<(typeof FIELDS)[number], string>;

/** The text of each box. The API answers null for a field without a value. */
function toValues(supplier?: Supplier): FormValues {
  const { name, ruc, email, phone } = supplier ?? {};
  return { name: name ?? "", ruc: ruc ?? "", email: email ?? "", phone: phone ?? "" };
}

const validate = zodValidate(supplierInputSchema);

/** An empty box means "no value". It is sent as null, so an edit can also clear a field. */
function toInput({ name, ruc, email, phone }: FormValues): SupplierInput {
  return { name, ruc: ruc.trim() || null, email: email.trim() || null, phone: phone.trim() || null };
}

type SupplierFormProps = {
  /** The supplier to edit. Without it, the form creates one. */
  supplier?: Supplier;
  onSaved?: (supplier: Supplier) => void;
  /** Shows a Cancel button, e.g. to close the dialog. */
  onCancel?: () => void;
};

/** Supplier form (RF-04, ADR-0006). The only one with Formik; see docs/design/forms-comparison.md. */
export function SupplierForm({ supplier, onSaved, onCancel }: SupplierFormProps) {
  const save = useSaveSupplier();
  const formik = useFormik<FormValues>({
    initialValues: toValues(supplier),
    validate: (values) => validate(toInput(values)),
    validateOnBlur: false, // a blur would erase the errors sent by the server
    onSubmit: async (values, form) => {
      form.setStatus(undefined);
      try {
        const data = supplierInputSchema.parse(toInput(values));
        const saved = await save.mutateAsync({ id: supplier?.id, data });
        toast.success(`Supplier ${saved.name} saved`);
        form.resetForm();
        onSaved?.(saved);
      } catch (error) {
        const message = applyServerErrors(error, {
          fields: FIELDS,
          setFieldError: form.setFieldError,
          setRootError: form.setStatus,
        });
        toast.error(message);
      }
    },
  });

  // React Hook Form moves the focus to the first invalid field alone; Formik does not.
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const errors = await formik.validateForm();
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) document.getElementById(`supplier-${firstInvalid}`)?.focus();
    await formik.submitForm();
  }

  function errorOf(field: keyof FormValues) {
    return formik.touched[field] ? formik.errors[field] : undefined;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4" aria-busy={formik.isSubmitting}>
      <FormRootError message={formik.status} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="supplier-name" label="Name" required error={errorOf("name")}>
          <Input
            {...fieldA11y("supplier-name", { error: errorOf("name"), required: true })}
            {...formik.getFieldProps("name")}
            placeholder="TecnoAndes S.A."
          />
        </FormField>

        <FormField id="supplier-ruc" label="RUC (tax ID)" error={errorOf("ruc")}>
          <Input
            {...fieldA11y("supplier-ruc", { error: errorOf("ruc") })}
            {...formik.getFieldProps("ruc")}
            inputMode="numeric"
            placeholder="1790012345001"
          />
        </FormField>

        <FormField id="supplier-email" label="Email" error={errorOf("email")}>
          <Input
            {...fieldA11y("supplier-email", { error: errorOf("email") })}
            {...formik.getFieldProps("email")}
            type="email"
            placeholder="sales@company.com"
          />
        </FormField>

        <FormField id="supplier-phone" label="Phone" error={errorOf("phone")}>
          <Input
            {...fieldA11y("supplier-phone", { error: errorOf("phone") })}
            {...formik.getFieldProps("phone")}
            type="tel"
            placeholder="0991234567"
          />
        </FormField>
      </div>

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={formik.isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={formik.isSubmitting}>
          {formik.isSubmitting ? "Saving..." : "Save supplier"}
        </Button>
      </div>
    </form>
  );
}
