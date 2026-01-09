import { isReservedTenantSlug, normalizeTenantSlug } from "./tenant-slug";

type RoutingInput = {
  host: string;
  pathname: string;
  rootDomain: string;
};

const INTERNAL_PATH_PREFIXES = [
  "/api",
  "/_next",
  "/img",
  "/icons",
  "/assets",
  "/dashboard",
  "/login",
  "/admin",
  "/sales",
  "/car",
  "/brand",
  "/brand",
  "/area",
  "/review"
];

const INTERNAL_PATHS = new Set([
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/sitemap-cars.xml",
  "/sitemap-sales.xml"
]);

function isInternalPath(pathname: string) {
  if (INTERNAL_PATHS.has(pathname)) return true;
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) return true;
  return INTERNAL_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function stripPort(host: string) {
  return host.split(":")[0].toLowerCase();
}

export function getTenantRewrite({ host, pathname, rootDomain }: RoutingInput): string | null {
  if (!pathname.startsWith("/")) return null;
  if (isInternalPath(pathname)) return null;

  const hostname = stripPort(host);
  const isRootHost = hostname === rootDomain || hostname === `www.${rootDomain}` || hostname === "localhost" || hostname === "127.0.0.1";
  const isSubdomainHost = hostname.endsWith(`.${rootDomain}`) && !isRootHost;

  if (isRootHost) {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) return null; // homepage
    const slug = normalizeTenantSlug(segments[0]);
    if (!slug || isReservedTenantSlug(slug)) return null;
    const rest = segments.slice(1).join("/");
    return `/sales/${slug}${rest ? `/${rest}` : ""}`;
  }

  if (isSubdomainHost) {
    const sub = hostname.slice(0, -(`.${rootDomain}`.length));
    const slug = normalizeTenantSlug(sub.split(".")[0] || "");
    if (!slug || isReservedTenantSlug(slug)) return null;
    const rest = pathname === "/" ? "" : pathname;
    return `/sales/${slug}${rest}`;
  }

  return null;
}
