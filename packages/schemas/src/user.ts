import { z } from "zod";
import { atLeastOneField } from "./patch";

/** Mirrors the `Role` enum in packages/db/prisma/schema.prisma. */
export const ROLES = ["ADMIN", "OPERATOR"] as const;

/** Saved in lower case, so "Ana@inv.ec" and "ana@inv.ec" are the same user. */
const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email, e.g. ana@company.com"));

/** bcrypt reads only the first 72 bytes, so a longer password would not be safer. */
const passwordSchema = z.string().min(12, "Use at least 12 characters").max(72, "Use at most 72 characters");

/** Login form (RF-01). It does not check the password rules: that would help to guess. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

/** Body of `POST /api/users` (UserInput in openapi.yaml). */
export const userInputSchema = z.strictObject({
  name: z.string().trim().min(1, "Name is required"),
  email: emailSchema,
  role: z.enum(ROLES, "Select a role"),
  password: passwordSchema,
  active: z.boolean().optional(),
});

/** Body of `PATCH /api/users/{id}` (UserPatch). */
export const userPatchSchema = atLeastOneField(userInputSchema.partial());

/** `User` in openapi.yaml: what the API answers for a user. Never the password. */
export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string().min(1),
  role: z.enum(ROLES),
  active: z.boolean(),
  createdAt: z.iso.datetime(),
});

export type UserRole = (typeof ROLES)[number];
export type UserInput = z.infer<typeof userInputSchema>;
export type UserPatch = z.infer<typeof userPatchSchema>;
export type User = z.infer<typeof userSchema>;
