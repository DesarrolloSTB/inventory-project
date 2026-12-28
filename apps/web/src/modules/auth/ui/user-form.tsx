"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ROLES, userInputSchema, type User, type UserInput } from "@inventory/schemas";
import { Button, Input, toast } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { OptionSelect } from "@/components/forms/option-select";
import { applyServerErrors } from "@/lib/forms/server-errors";
import { useSaveUser } from "../api";

const FIELDS = ["name", "email", "role", "password"] as const;
const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: role }));

type FormValues = Pick<UserInput, (typeof FIELDS)[number]>;

/** When editing, an empty password box means "keep the current one". */
const editSchema = userInputSchema.extend({ password: z.literal("").or(userInputSchema.shape.password) });

/** Form to create a user or edit `user` (RF-02, S8). */
export function UserForm({ user, onSaved, onCancel }: { user?: User; onSaved: () => void; onCancel: () => void }) {
  const save = useSaveUser();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(user ? editSchema : userInputSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      role: user?.role ?? "OPERATOR",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async ({ password, ...data }) => {
    try {
      const saved = await save.mutateAsync({ id: user?.id, data: { ...data, ...(password && { password }) } });
      toast.success(`User ${saved.name} saved`);
      onSaved();
    } catch (error) {
      const message = applyServerErrors(error, {
        fields: FIELDS,
        setFieldError: (field, text) => setError(field, { type: "server", message: text }),
        setRootError: (text) => setError("root.server", { type: "server", message: text }),
      });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-busy={isSubmitting}>
      <FormRootError message={errors.root?.server?.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="user-name" label="Name" required error={errors.name?.message}>
          <Input
            {...fieldA11y("user-name", { error: errors.name?.message, required: true })}
            {...register("name")}
            autoComplete="off"
            placeholder="Ana Perez"
          />
        </FormField>

        <FormField id="user-email" label="Email" required error={errors.email?.message}>
          <Input
            {...fieldA11y("user-email", { error: errors.email?.message, required: true })}
            {...register("email")}
            type="email"
            autoComplete="off"
            placeholder="ana@company.com"
          />
        </FormField>

        <FormField id="user-role" label="Role" required error={errors.role?.message}>
          <OptionSelect
            name="role"
            control={control}
            options={ROLE_OPTIONS}
            placeholder="Select a role"
            a11y={fieldA11y("user-role", { error: errors.role?.message, required: true })}
          />
        </FormField>

        <FormField
          id="user-password"
          label="Password"
          required={!user}
          error={errors.password?.message}
          hint={user ? "Leave it empty to keep the current one" : "At least 12 characters"}
        >
          <Input
            {...fieldA11y("user-password", { error: errors.password?.message, hint: true, required: !user })}
            {...register("password")}
            type="password"
            autoComplete="new-password"
          />
        </FormField>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : user ? "Save changes" : "Create user"}
        </Button>
      </div>
    </form>
  );
}
