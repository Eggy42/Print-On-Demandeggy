import "server-only";
import { createHash } from "node:crypto";
import { and, count, eq, gte, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { loginAttempts } from "@/lib/db/schema";

export const MAX_FAILED_ATTEMPTS = 5;
export const WINDOW_MINUTES = 15;

/** IPs are hashed with the session secret so raw addresses are never stored. */
export function hashIp(ip: string, secret: string) {
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex").slice(0, 32);
}

export async function isLockedOut(ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000);
  const [row] = await db
    .select({ n: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ipHash, ipHash), eq(loginAttempts.success, false), gte(loginAttempts.createdAt, since)));
  return (row?.n ?? 0) >= MAX_FAILED_ATTEMPTS;
}

export async function recordAttempt(ipHash: string, success: boolean) {
  await db.insert(loginAttempts).values({ ipHash, success });
  // Housekeeping: keep only a day of history.
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(Date.now() - 86_400_000)));
}
