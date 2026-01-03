import { NextRequest, NextResponse } from "next/server";
import { getTenantRewrite } from "./lib/tenant-routing";

const ROOT_DOMAIN = process.env.ROOT_DOMAIN ?? "mobilhub.id";

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const host = req.headers.get("host") || "";
  const pathname = url.pathname;

  // Never rewrite Next internals, APIs, or static assets from /public.
  if (pathname.startsWith("/_next") || pathname.startsWith("/api")) return NextResponse.next();
  if (
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/site.webmanifest" ||
    pathname === "/manifest.json" ||
    // legal / public pages
    pathname === "/faq" ||
    pathname === "/terms" ||
    pathname === "/privacy"
  ) {
    return NextResponse.next();
  }
  if (pathname.startsWith("/img") || pathname.startsWith("/icons") || pathname.startsWith("/assets")) {
    return NextResponse.next();
  }
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) return NextResponse.next();

  /**
   * Multi-tenant routing (NO DB access here):
   * - Root domain: mobilhub.id/{slug}{rest} -> /sales/{slug}{rest}
   * - Subdomain: {slug}.mobilhub.id{rest} -> /sales/{slug}{rest}
   *
   * Plan enforcement happens server-side in the tenant layout (`/sales/[slug]/layout.tsx`).
   */
  const rewritePath = getTenantRewrite({ host, pathname, rootDomain: ROOT_DOMAIN });
  if (!rewritePath) return NextResponse.next();

  url.pathname = rewritePath;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"]
};
