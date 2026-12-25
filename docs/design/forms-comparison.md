# Formik and React Hook Form in this project

Jira: [IP-32](https://brunosapedro123.atlassian.net/browse/IP-32) · Decision: [ADR-0006](../adr/ADR-0006-forms.md)

The comparison uses our own forms, which share the same Zod schemas, inputs and error messages:

- **React Hook Form (RHF):** `product-form.tsx` and `movement-form.tsx` (IP-31).
- **Formik:** `supplier-form.tsx` (IP-32).

## Results

| Point | React Hook Form 7 | Formik 2 |
| --- | --- | --- |
| Renders while typing 20 characters in one field | 0 | 40 |
| Library size (minified and gzip, without React and Zod) | 14.4 kB with the Zod resolver | 13.4 kB |
| Lines of the form | 185 (product, 6 fields), 186 (movement, 4 fields) | 106 (supplier, 4 text fields) plus 16 of the adapter |
| Zod | Official `zodResolver` | Our adapter, `lib/forms/zod-formik.ts` |
| Focus on the first invalid field | Automatic | We wrote it in `handleSubmit` |
| Errors of the server | `setError`, next to the field | `setFieldError`; needs `validateOnBlur: false`, or a blur erases them |
| Select of `@inventory/ui` | Needs `Controller` | Not used in this form |

The lines are not a direct comparison: the RHF forms have selects, radio buttons and props to edit, and the Formik form does not.

## Why the renders are different

- **RHF** leaves the value in the HTML input (uncontrolled) and reads it when it is needed: `{...register("name")}`.
- **Formik** keeps every value in React state (controlled). Each key press changes the value and then the validation result, so the whole form renders twice: `{...formik.getFieldProps("name")}`.

With 4 fields nobody notices it. It matters in long forms or with slow components inside.

## When to use each one

- **RHF:** our default. Fewer renders, focus and Zod work without extra code.
- **Formik:** acceptable for a small form, or in a project that already uses it. Its model is easier to explain, because everything is normal React state.

## How it was measured

- Renders: React `Profiler` (the data that React DevTools shows) around each form in development mode, typing 20 characters in the Name field of the product form and of the supplier form, before any error is shown.
- Size: `esbuild --bundle --minify` of the hook that each form imports, then `gzip -9`.
- Date: 2026-12-25, React 19.3, react-hook-form 7.93, Formik 2.4.9.
