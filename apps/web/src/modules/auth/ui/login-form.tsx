"use client";

import { useActionState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Input } from "@inventory/ui";
import { FormField, FormRootError, fieldA11y } from "@/components/forms/form-field";
import { signInAction } from "../actions";

/** S1 Login form (docs/design/ui-ux.md). The server checks everything; it also works without JavaScript. */
export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, action, pending] = useActionState(signInAction, { email: "" });
  const queryClient = useQueryClient();

  // The next user of this browser tab must not see the data of the last one.
  useEffect(() => queryClient.clear(), [queryClient]);

  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  return (
    <form action={action} noValidate className="flex flex-col gap-4" aria-busy={pending}>
      <FormRootError message={state.error} />
      {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}

      <FormField id="login-email" label="Email" error={emailError}>
        <Input
          {...fieldA11y("login-email", { error: emailError, required: true })}
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
        />
      </FormField>

      <FormField id="login-password" label="Password" error={passwordError}>
        <Input
          {...fieldA11y("login-password", { error: passwordError, required: true })}
          name="password"
          type="password"
          autoComplete="current-password"
        />
      </FormField>

      <Button type="submit" disabled={pending} className="min-h-11 w-full lg:min-h-9">
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
