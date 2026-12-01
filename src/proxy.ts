import { auth } from "@/lib/auth";

export default auth((request) => {
  const { nextUrl } = request;
  const pathname = nextUrl.pathname;
  const session = request.auth;

  // If already logged in and visiting /login, redirect to appropriate dashboard
  if (pathname === "/login" && session?.user) {
    if (session.user.role === "ADMIN") {
      return Response.redirect(new URL("/admin", nextUrl));
    } else if (session.user.role === "KITCHEN") {
      return Response.redirect(new URL("/kitchen", nextUrl));
    }
  }

  // Kitchen routes - require KITCHEN or ADMIN role
  if (pathname.startsWith("/kitchen")) {
    if (!session?.user) {
      return Response.redirect(new URL("/login", nextUrl));
    }
    if (session.user.role !== "KITCHEN" && session.user.role !== "ADMIN") {
      return Response.redirect(new URL("/login", nextUrl));
    }
  }

  // Admin routes - require ADMIN role only
  if (pathname.startsWith("/admin")) {
    if (!session?.user) {
      return Response.redirect(new URL("/login", nextUrl));
    }
    if (session.user.role !== "ADMIN") {
      return Response.redirect(new URL("/login", nextUrl));
    }
  }

  // Allow the request to continue
  return;
});

export const config = {
  matcher: ["/login", "/kitchen/:path*", "/admin/:path*"],
};
