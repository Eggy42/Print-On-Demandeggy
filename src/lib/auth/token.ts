import { jwtVerify, SignJWT } from "jose";

/**
 * Session tokens: short JWTs signed with SESSION_SECRET (HS256).
 * Kept free of Node-only APIs so the request proxy can verify them too.
 */
export const SESSION_COOKIE = "ll_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionClaims = { sub: string; role: "owner" };

function key(secret: string) {
  return new TextEncoder().encode(secret);
}

export async function signSession(email: string, secret: string): Promise<string> {
  return new SignJWT({ role: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .setIssuer("lantern-and-loom")
    .sign(key(secret));
}

export async function verifySession(token: string | undefined, secret: string | undefined): Promise<SessionClaims | null> {
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"],
      issuer: "lantern-and-loom",
    });
    if (payload.role !== "owner" || typeof payload.sub !== "string") return null;
    return { sub: payload.sub, role: "owner" };
  } catch {
    return null;
  }
}
