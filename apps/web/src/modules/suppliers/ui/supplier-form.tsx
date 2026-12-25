"use client";

import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFormik } from "formik";
import { supplierInputSchema, type Supplier, type SupplierInput } from "@inventory/schemas";
import { Button, Input, toast } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { applyServerErrors } from "@/lib/forms/server-errors";
import { zodValidate } from "@/lib/forms/zod-formik";
import { createSupplier } from "../api";

const FIELDS = ["name", "ruc", "email", "phone"] as const;
type FormValues = Record<(typeof FIELDS)[number], string>;

const EMPTY: FormValues = { name: "", ruc: "", email: "", phone: "" };
const validate = zodValidate(supplierInputSchema);

/** An empty box means "no value": the API expects the field to be absent, not "". */
function toInput({ name, ruc, email, phone }: FormValues): SupplierInput {
  return { name, ruc: ruc.trim() || undefined, email: email.trim() || undefined, phone: phone.trim() || undefined };
}

/** Supplier form (RF-04, ADR-0006). The only one with Formik; see docs/design/forms-comparison.md. */
export function SupplierForm({ onSaved }: { onSaved?: (supplier: Supplier) => void }) {
  const queryClient = useQueryClient();
  const formik = useFormik<FormValues>({
    initialValues: EMPTY,
    validate: (values) => validate(toInput(values)),
    validateOnBlur: false, // a blur would erase the errors sent by the server
    onSubmit: async (values, form) => {
      form.setStatus(undefined);
      try {
        const supplier = await createSupplier(supplierInputSchema.parse(toInput(values)));
        toast.success(`Supplier ${supplier.name} saved`);
        form.resetForm();
        void queryClient.invalidateQueries({ queryKey: ["suppliers"] }); // options of the product form
        onSaved?.(supplier);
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

      <Button type="submit" disabled={formik.isSubmitting} className="self-end">
        {formik.isSubmitting ? "Saving..." : "Save supplier"}
      </Button>
    </form>
  );
}
