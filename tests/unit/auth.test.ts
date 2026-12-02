import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { isLockedOut, MAX_FAILED_ATTEMPTS, recordAttempt } from "@/lib/auth/rate-limit";
import { signSession, verifySession } from "@/lib/auth/token";

const SECRET = "a".repeat(40);

describe("password hashing", () => {
  it("verifies the right password and rejects the wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash.startsWith("scrypt.")).toBe(true);
    expect(hash).not.toContain("$"); // safe inside .env files
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batterY", hash)).toBe(false);
  });

  it("uses a fresh salt each time", async () => {
    expect(await hashPassword("same password 123")).not.toBe(await hashPassword("same password 123"));
  });

  it("rejects short passwords and malformed hashes", async () => {
    await expect(hashPassword("short")).rejects.toThrow();
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
    expect(await verifyPassword("anything", "scrypt.x.y.z.a.b")).toBe(false);
  });

  it("verifies the hash configured for the test environment", async () => {
    expect(await verifyPassword("correct horse battery", process.env.OWNER_PASSWORD_HASH!)).toBe(true);
  });
});

describe("session tokens", () => {
  it("round-trips a valid owner session", async () => {
    const token = await signSession("owner@example.com", SECRET);
    expect(await verifySession(token, SECRET)).toEqual({ sub: "owner@example.com", role: "owner" });
  });

  it("rejects tokens signed with another secret, tampered tokens and missing input", async () => {
    const token = await signSession("owner@example.com", SECRET);
    expect(await verifySession(token, "b".repeat(40))).toBeNull();
    expect(await verifySession(`${token.slice(0, -3)}abc`, SECRET)).toBeNull();
    expect(await verifySession(undefined, SECRET)).toBeNull();
    expect(await verifySession(token, undefined)).toBeNull();
  });
});

describe("login rate limiting", () => {
  it(`locks out after ${MAX_FAILED_ATTEMPTS} failures from the same address`, async () => {
    for (let i = 0; i < MAX_FAILED_ATTEMPTS - 1; i++) await recordAttempt("ip-a", false);
    expect(await isLockedOut("ip-a")).toBe(false);
    await recordAttempt("ip-a", false);
    expect(await isLockedOut("ip-a")).toBe(true);
    expect(await isLockedOut("ip-b")).toBe(false);
  });
});
