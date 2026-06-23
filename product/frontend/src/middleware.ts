import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// ── Public paths that never require auth ──────────────────────────────────────
const ORG_PUBLIC   = ["/auth/login", "/auth/register", "/"];
const SA_PUBLIC    = ["/superadmin/login"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── SuperAdmin panel (/superadmin/*) ────────────────────────────────────────
  if (pathname.startsWith("/superadmin")) {
    const isSAPublic = SA_PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"));
    if (isSAPublic) return NextResponse.next();

    const saToken = request.cookies.get("ae_sa_token")?.value;
    if (!saToken) {
      const loginUrl = new URL("/superadmin/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // ── Org panel (everything else) ─────────────────────────────────────────────
  const isOrgPublic = ORG_PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (isOrgPublic) return NextResponse.next();

  const orgToken = request.cookies.get("ae_access_token")?.value;
  if (!orgToken) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
