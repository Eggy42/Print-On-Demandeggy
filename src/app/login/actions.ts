"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth/password";
import { hashIp, isLockedOut, MAX_FAILED_ATTEMPTS, recordAttempt, WINDOW_MINUTES } from "@/lib/auth/rate-limit";
import { createSession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export type LoginState = { error: string } | null;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const env = getEnv();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = hashIp(ip, env.SESSION_SECRET);

  if (await isLockedOut(ipHash)) {
    return { error: `Too many failed attempts. Try again in ${WINDOW_MINUTES} minutes.` };
  }

  // Always run the password check so response timing doesn't reveal whether the email matched.
  const passwordOk = await verifyPassword(password, env.OWNER_PASSWORD_HASH);
  const ok = passwordOk && email === env.OWNER_EMAIL.toLowerCase();
  await recordAttempt(ipHash, ok);

  if (!ok) return { error: `Email or password is incorrect. (${MAX_FAILED_ATTEMPTS} attempts allowed per ${WINDOW_MINUTES} minutes.)` };

  await createSession(env.OWNER_EMAIL);
  redirect("/");
}
