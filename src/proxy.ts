import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/token";

/**
 * First line of defence: bounce unauthenticated visitors to /login.
 * Pages and API routes still verify the session themselves (see lib/auth/session.ts).
 */
const PUBLIC_PATHS = ["/login", "/api/health"];
// Machine-to-machine routes authenticate with CRON_SECRET inside the handler.
const MACHINE_PATHS = ["/api/agents/run"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  if (MACHINE_PATHS.includes(pathname) && request.headers.get("authorization")) return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET);
  if (session) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/).*)"],
};
