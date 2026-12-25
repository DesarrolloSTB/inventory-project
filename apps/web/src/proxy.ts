import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@inventory/schemas";
import { auth } from "@/auth";

const READ_METHODS = ["GET", "HEAD", "OPTIONS"];

/** Browsers always send Origin in a write. Without it the caller is not a browser, so CSRF is not possible. */
function isForeignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || READ_METHODS.includes(request.method)) return false;
  const allowed = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((item) => item.trim());
  return !allowed.includes(origin) && URL.parse(origin)?.host !== request.headers.get("host");
}

/**
 * Runs before the routes of `matcher` (Next.js 16 calls Middleware "Proxy").
 * It is only the first filter: lib/authz.ts decides who can see or change data.
 */
export const proxy = auth((request) => {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (!isForeignOrigin(request)) return NextResponse.next();
    const body: ApiErrorBody = { error: "Origin not allowed", requestId: crypto.randomUUID() };
    return NextResponse.json(body, { status: 403 }); // CSRF (MON-07)
  }

  if (request.auth) return NextResponse.next();
  const login = new URL("/login", request.nextUrl);
  login.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(login);
});

export const config = {
  matcher: [
    "/api/:path*",
    // The private pages: everything inside src/app/(dashboard).
    "/dashboard/:path*",
    "/products/:path*",
    "/movements/:path*",
    "/categories/:path*",
    "/suppliers/:path*",
    "/users/:path*",
  ],
};
