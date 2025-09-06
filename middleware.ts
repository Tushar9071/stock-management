import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { Role } from "@prisma/client";

// Define protected routes
const protectedRoutes = [
  "/dashboard",
  "/products",
  "/categories",
  "/suppliers",
  "/purchases",
  "/sales",
  "/reports",
  "/api/products",
  "/api/categories",
  "/api/suppliers",
  "/api/purchases",
  "/api/sales",
  "/api/reports",
];

// Define auth routes (redirect to dashboard if already authenticated)
const authRoutes = ["/login", "/register"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  // Check if the route is protected
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  // Check if the route is an auth route
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  // If trying to access protected route without authentication
  if (isProtectedRoute && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If trying to access auth routes while authenticated
  if (isAuthRoute && token) {
    // Check user role for redirect destination
    try {
      const user = verifyToken(token);
      if (user && user.role === Role.CASHIER) {
        return NextResponse.redirect(new URL("/dashboard/sales", request.url));
      }
    } catch (error) {
      // If token is invalid, continue to login
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Special handling for cashiers accessing /dashboard directly
  if (pathname === "/dashboard" && token) {
    try {
      const user = verifyToken(token);
      if (user && user.role === Role.CASHIER) {
        return NextResponse.redirect(new URL("/dashboard/sales", request.url));
      }
    } catch (error) {
      // If token is invalid, let it continue and be handled by auth check
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.jpeg$|.*\\.gif$|.*\\.svg$).*)",
  ],
};
