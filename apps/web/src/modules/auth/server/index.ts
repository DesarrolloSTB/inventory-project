import { compare, hash } from "bcryptjs";
import { prisma } from "@inventory/db";
import type { PageQuery, UserInput, UserPatch } from "@inventory/schemas";
import { HttpError, isPrismaError } from "@/lib/errors";
import { pageArgs } from "@/lib/paginate";

export { clearLoginAttempts, takeLoginAttempt } from "./login-attempts";

const BCRYPT_ROUNDS = 12; // MON-02 in docs/security/owasp-matrix.md

/** Hash of a random text. Comparing with it takes as long as with a real one. */
const UNKNOWN_USER_HASH = "$2b$12$ur8lAed07.18jWxV01CRsuYhbmMHqWWAEkOs8O2wuRm5A9RQV57km";

/** The password hash never leaves this file. */
const publicFields = { id: true, email: true, name: true, role: true, active: true, createdAt: true } as const;

/**
 * The active user with this email and password, or null. A wrong email and a
 * wrong password take the same time, so nobody can find out which emails exist.
 */
export async function findUserByCredentials(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  const active = user?.active ? user : null;
  const matches = await compare(password, active?.passwordHash ?? UNKNOWN_USER_HASH);
  return active && matches ? { id: active.id, name: active.name, email: active.email, role: active.role } : null;
}

export async function listUsers(page: PageQuery) {
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({ select: publicFields, orderBy: [{ name: "asc" }, { id: "asc" }], ...pageArgs(page) }),
    prisma.user.count(),
  ]);
  return { items, ...page, total };
}

export function getUser(id: string) {
  return prisma.user.findUniqueOrThrow({ where: { id }, select: publicFields });
}

function writeError(error: unknown): unknown {
  if (!isPrismaError(error, "P2002")) return error;
  const message = "Another user already has this email";
  return new HttpError(409, message, { email: [message] });
}

export async function createUser({ password, ...data }: UserInput) {
  const passwordHash = await hash(password, BCRYPT_ROUNDS);
  try {
    return await prisma.user.create({ data: { ...data, passwordHash }, select: publicFields });
  } catch (error) {
    throw writeError(error);
  }
}

/** `adminId` is who makes the change. Admins cannot lock themselves out, so one always remains. */
export async function updateUser(id: string, { password, ...data }: UserPatch, adminId: string) {
  if (id === adminId && (data.active === false || (data.role && data.role !== "ADMIN"))) {
    throw new HttpError(409, "You cannot remove your own admin access");
  }
  const passwordHash = password && (await hash(password, BCRYPT_ROUNDS));
  try {
    return await prisma.user.update({
      where: { id },
      data: { ...data, ...(passwordHash && { passwordHash }) },
      select: publicFields,
    });
  } catch (error) {
    throw writeError(error);
  }
}

export async function deleteUser(id: string, adminId: string) {
  if (id === adminId) throw new HttpError(409, "You cannot delete your own user");
  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    if (isPrismaError(error, "P2003")) {
      throw new HttpError(409, "The user has stock movements. Deactivate the user instead.");
    }
    throw error;
  }
}
