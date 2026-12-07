import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { token } = req.nextauth;
    const { pathname } = req.nextUrl;

    if (token?.mustChangePassword && pathname !== "/auth/change-password") {
      return NextResponse.redirect(new URL("/auth/change-password", req.url));
    }

    const staffRole = token?.staffRole as string | undefined;

    if (pathname.startsWith("/admin") && staffRole !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (staffRole === "admin") return; 

    const ANALYTICS_ROLES = new Set(["analista", "gerente_operacao", "coordenador", "supervisor"]);
    if (pathname.startsWith("/analytics") && !ANALYTICS_ROLES.has(staffRole || "")) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (pathname.startsWith("/coordenador") && staffRole !== "coordenador") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (pathname.startsWith("/supervisor") && staffRole !== "supervisor") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    const ANALISTA_PAGE_ROLES = new Set(["analista", "gerente_operacao", "coordenador", "supervisor"]);
    if (pathname.startsWith("/analista") && !ANALISTA_PAGE_ROLES.has(staffRole || "")) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  },
  {
    secret: process.env.NEXTAUTH_SECRET ?? "dev-insecure-nextauth-secret-change-me",
    callbacks: { authorized: ({ token }) => !!token },
    pages: { signIn: "/auth/login" },
  }
);

export const config = {
  matcher: [
    "/((?!auth/login|auth/register|auth/forgot-password|auth/reset-password|api/|_next/|images/|vso-logo\\.png|favicon\\.ico).*)",
  ],
};
