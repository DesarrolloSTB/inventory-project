import { describe, expect, it } from "vitest";
import { loginSchema, userInputSchema, userPatchSchema } from "../src";

const user = { name: "Ana Perez", email: "ana@inv.ec", role: "OPERATOR", password: "correct horse" };

describe("userInputSchema (RF-02)", () => {
  it("saves the email in lower case and without spaces", () => {
    expect(userInputSchema.parse({ ...user, email: " Ana@INV.ec " }).email).toBe("ana@inv.ec");
  });

  it.each([
    ["an unknown role", { role: "OWNER" }],
    ["a password of 11 characters", { password: "12345678901" }],
    ["a password that bcrypt would cut", { password: "a".repeat(73) }],
    ["a wrong email", { email: "ana" }],
    ["an extra field", { passwordHash: "x" }],
  ])("rejects %s", (_case, change) => {
    expect(userInputSchema.safeParse({ ...user, ...change }).success).toBe(false);
  });
});

describe("userPatchSchema", () => {
  it("accepts one field and rejects none", () => {
    expect(userPatchSchema.parse({ role: "ADMIN" })).toEqual({ role: "ADMIN" });
    expect(userPatchSchema.safeParse({}).success).toBe(false);
  });
});

describe("loginSchema (RF-01)", () => {
  it("asks for both fields, but does not tell the password rules", () => {
    expect(loginSchema.safeParse({ email: "ana@inv.ec", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "ana@inv.ec", password: "short" }).success).toBe(true);
  });
});
