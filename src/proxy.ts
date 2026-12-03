import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/rep") && session.role !== "rep") {
    return NextResponse.redirect(new URL("/student", request.url));
  }

  const studentOnly =
    pathname.startsWith("/student") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/payment");

  if (studentOnly && session.role !== "student") {
    return NextResponse.redirect(new URL("/rep", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/rep/:path*",
    "/student/:path*",
    "/checkout/:path*",
    "/payment/:path*",
  ],
};
