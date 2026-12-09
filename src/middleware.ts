import { NextResponse, type NextRequest } from "next/server";

/** Password-protects /admin with HTTP basic auth (user "admin", password from ADMIN_PASSWORD). */
export function middleware(req: NextRequest) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    // No password set: allow locally, block in production.
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return new NextResponse("Admin is disabled until ADMIN_PASSWORD is set.", { status: 503 });
  }
  const header = req.headers.get("authorization") || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const [user, pass] = atob(encoded).split(":");
    if (user === "admin" && pass === password) return NextResponse.next();
  }
  return new NextResponse("Authentication required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="The Bakery admin"' } });
}

export const config = { matcher: ["/admin/:path*"] };
