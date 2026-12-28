import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma, type Role } from "@inventory/db";
import { auth } from "@/auth";
import { HttpError } from "./errors";

export type SessionUser = { id: string; name: string; role: Role };

/**
 * The signed-in user, or null. The cookie only says who it is: the role and
 * `active` come from the database, so a change works at once (ADR-0004).
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const id = (await auth())?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, role: true, active: true },
  });
  return user?.active ? { id: user.id, name: user.name, role: user.role } : null;
});

/** For the API: returns the user, or throws 401 (no session) or 403 (other role). */
export async function requireRole(...roles: [Role, ...Role[]]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Sign in to continue");
  if (!roles.includes(user.role)) throw new HttpError(403, "You do not have permission to do this");
  return user;
}

/** For the pages: returns the user, or goes to the login page. */
export async function requirePageUser(): Promise<SessionUser> {
  await connection(); // Auth.js uses random values, which a page cannot do at build time
  return (await getSessionUser()) ?? redirect("/login");
}
