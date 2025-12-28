import { ReactNode } from "react";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getSalesTenantSeo } from "../../../lib/sales-tenant";

const ROOT_DOMAIN = process.env.ROOT_DOMAIN ?? "mobilhub.id";

function hostnameFromHost(host: string) {
  return (host || "").split(":")[0].toLowerCase();
}

function getQueryStringFromHeaders(h: Headers) {
  const candidates = [
    h.get("x-forwarded-uri"),
    h.get("x-original-uri"),
    h.get("x-url"),
    h.get("x-next-url"),
    h.get("next-url")
  ].filter(Boolean) as string[];

  for (const c of candidates) {
    try {
      const u = c.startsWith("http") ? new URL(c) : new URL(`https://example.com${c}`);
      return u.search || "";
    } catch {
      // ignore
    }
  }
  return "";
}

function getPathnameFromHeaders(h: Headers) {
  const candidates = [
    h.get("x-forwarded-uri"),
    h.get("x-original-uri"),
    h.get("x-url"),
    h.get("x-next-url"),
    h.get("next-url")
  ].filter(Boolean) as string[];

  for (const c of candidates) {
    try {
      const u = c.startsWith("http") ? new URL(c) : new URL(`https://example.com${c}`);
      return u.pathname || "";
    } catch {
      // ignore
    }
  }
  return "";
}

function tenantPathFromParams(tenantPath?: string[]) {
  if (!tenantPath || tenantPath.length === 0) return "";
  return `/${tenantPath.join("/")}`;
}

export async function generateMetadata({ params }: { params: Promise<any> }): Promise<Metadata> {
  const { slug, tenantPath } = (await params) as { slug: string; tenantPath?: string[] };
  const sales = await getSalesTenantSeo(slug);
  if (!sales) return {};
  const h = await headers();
  const hostHeader = h.get("host") || "";
  const hostname = hostnameFromHost(hostHeader);
  const isRootDomainRequest = hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`;
  const isSubdomainRequest = hostname.endsWith(`.${ROOT_DOMAIN}`) && !isRootDomainRequest;

  const path = tenantPathFromParams(tenantPath);
  const safePath = path?.startsWith("/") ? path : `/${path || ""}`;
  const canonical = `https://${sales.slug}.${ROOT_DOMAIN}${safePath}`;
  const cityLabel = sales.city ? ` ${sales.city}` : "";
  const title = `Sales Mobil${cityLabel} - ${sales.name}`;
  const description = `Hubungi ${sales.name}, sales mobil${cityLabel}. Lihat katalog mobil, promo, dan testimoni.`;
  const rawOgImage = sales.photoUrl || "/images/og-default.jpg";
  const ogImage = rawOgImage.startsWith("http") ? rawOgImage : `https://${ROOT_DOMAIN}${rawOgImage.startsWith("/") ? rawOgImage : `/${rawOgImage}`}`;

  return {
    title,
    description,
    alternates: {
      canonical
    },
    robots: isSubdomainRequest ? { index: true, follow: true } : undefined,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "MobilHub",
      type: "website",
      images: [{ url: ogImage }]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage]
    }
  };
}

export default async function SalesTenantLayout({
  children,
  params
}: {
  children: ReactNode;
  params: Promise<any>;
}) {
  const { slug, tenantPath } = (await params) as { slug: string; tenantPath?: string[] };
  const sales = await getSalesTenantSeo(slug);
  if (!sales) notFound();

  const h = await headers();
  const hostHeader = h.get("host") || "";
  const hostname = hostnameFromHost(hostHeader);

  const isRootDomainRequest = hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`;
  const isSubdomainRequest = hostname.endsWith(`.${ROOT_DOMAIN}`) && !isRootDomainRequest;

  const path = tenantPathFromParams(tenantPath);
  const search = getQueryStringFromHeaders(h);
  const originalPathname = getPathnameFromHeaders(h);
  const originalWasSalesPath = originalPathname.startsWith("/sales/");

  if (sales.plan === "growth" && isSubdomainRequest) {
    permanentRedirect(`https://${ROOT_DOMAIN}/${sales.slug}${path}${search}`);
  }

  if ((sales.plan === "business" || sales.plan === "enterprise") && isRootDomainRequest && !originalWasSalesPath) {
    permanentRedirect(`https://${sales.slug}.${ROOT_DOMAIN}${path}${search}`);
  }

  return <>{children}</>;
}
