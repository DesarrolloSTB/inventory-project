import { hashSync } from "bcryptjs";
import { describe, expect, it, vi } from "vitest";
import { clearLoginAttempts, findUserByCredentials, takeLoginAttempt } from "@/modules/auth/server";

const mocks = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock("@inventory/db", async (original) => ({
  ...(await original<typeof import("@inventory/db")>()),
  prisma: { user: { findUnique: mocks.findUnique } },
}));

const ana = {
  id: "1",
  name: "Ana",
  email: "ana@inv.ec",
  role: "OPERATOR",
  active: true,
  passwordHash: hashSync("correct horse", 4),
};

describe("findUserByCredentials (RF-01, MON-02)", () => {
  it("returns the user with the role, without the hash", async () => {
    mocks.findUnique.mockResolvedValue(ana);
    const user = await findUserByCredentials(ana.email, "correct horse");
    expect(user).toEqual({ id: "1", name: "Ana", email: "ana@inv.ec", role: "OPERATOR" });
  });

  it("gives the same answer to a wrong password, an unknown email and an inactive user", async () => {
    mocks.findUnique.mockResolvedValue(ana);
    expect(await findUserByCredentials(ana.email, "wrong")).toBeNull();
    mocks.findUnique.mockResolvedValue(null);
    expect(await findUserByCredentials("nobody@inv.ec", "correct horse")).toBeNull();
    mocks.findUnique.mockResolvedValue({ ...ana, active: false });
    expect(await findUserByCredentials(ana.email, "correct horse")).toBeNull();
  });
});

describe("takeLoginAttempt (MON-02)", () => {
  it("blocks the 6th attempt of a minute, only for that email", () => {
    const attempts = [1, 2, 3, 4, 5, 6].map(() => takeLoginAttempt("a@inv.ec", 0));
    expect(attempts).toEqual([true, true, true, true, true, false]);
    expect(takeLoginAttempt("b@inv.ec", 0)).toBe(true);
    expect(takeLoginAttempt("a@inv.ec", 60_000)).toBe(true);
  });

  it("starts again after a correct sign-in", () => {
    for (let i = 0; i < 5; i++) takeLoginAttempt("c@inv.ec", 0);
    clearLoginAttempts("c@inv.ec");
    expect(takeLoginAttempt("c@inv.ec", 0)).toBe(true);
  });
});
