import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getEnv } from "@/lib/env";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession, type SessionClaims } from "./token";

/**
 * Data Access Layer for authentication. Every page, server action and API
 * route that touches business data calls `requireOwner()` — the request proxy
 * is only a first line of defence.
 */
export const getOwner = cache(async (): Promise<SessionClaims | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const env = getEnv();
  const claims = await verifySession(token, env.SESSION_SECRET);
  if (!claims || claims.sub.toLowerCase() !== env.OWNER_EMAIL.toLowerCase()) return null;
  return claims;
});

export async function requireOwner(): Promise<SessionClaims> {
  const owner = await getOwner();
  if (!owner) redirect("/login");
  return owner;
}

export async function createSession(email: string) {
  const env = getEnv();
  const token = await signSession(email, env.SESSION_SECRET);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}
