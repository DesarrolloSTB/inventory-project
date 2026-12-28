"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { loginSchema, toFieldErrors, type FieldErrors } from "@inventory/schemas";
import { signIn, signOut } from "@/auth";

export type LoginState = { email: string; error?: string; fieldErrors?: FieldErrors };

function messageOf(error: AuthError): string {
  if (!(error instanceof CredentialsSignin)) return "The server had a problem. Try again in a moment.";
  if (error.code === "too_many_attempts") return "Too many attempts. Wait a minute and try again.";
  return "Email or password is wrong"; // it never says which one (RF-01)
}

/** Creates the session and goes to the page the user wanted, or to the dashboard. */
export async function signInAction(_previous: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { email, fieldErrors: toFieldErrors(parsed.error) };

  try {
    // Auth.js only accepts a callbackUrl of this same site.
    await signIn("credentials", { ...parsed.data, redirectTo: String(form.get("callbackUrl") || "/dashboard") });
  } catch (error) {
    if (error instanceof AuthError) return { email, error: messageOf(error) };
    throw error; // the redirect of a correct sign-in
  }
  return { email };
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
