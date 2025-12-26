import { ReactNode } from "react";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { getSalesTenantPlan } from "../../../lib/sales-tenant";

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

function tenantPathFromParams(tenantPath?: string[]) {
  if (!tenantPath || tenantPath.length === 0) return "";
  return `/${tenantPath.join("/")}`;
}

export async function generateMetadata({ params }: { params: Promise<any> }) {
  const { slug, tenantPath } = (await params) as { slug: string; tenantPath?: string[] };
  const sales = await getSalesTenantPlan(slug);
  if (!sales) return {};
  const path = tenantPathFromParams(tenantPath);
  const canonical =
    sales.plan === "growth"
      ? `https://${ROOT_DOMAIN}/${sales.slug}${path}`
      : `https://${sales.slug}.${ROOT_DOMAIN}${path}`;

  return {
    alternates: {
      canonical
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
  const sales = await getSalesTenantPlan(slug);
  if (!sales) notFound();

  const h = await headers();
  const hostHeader = h.get("host") || "";
  const hostname = hostnameFromHost(hostHeader);

  const isRootDomainRequest = hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`;
  const isSubdomainRequest = hostname.endsWith(`.${ROOT_DOMAIN}`) && !isRootDomainRequest;

  const path = tenantPathFromParams(tenantPath);
  const search = getQueryStringFromHeaders(h);

  if (sales.plan === "growth" && isSubdomainRequest) {
    permanentRedirect(`https://${ROOT_DOMAIN}/${sales.slug}${path}${search}`);
  }

  if ((sales.plan === "business" || sales.plan === "enterprise") && isRootDomainRequest) {
    permanentRedirect(`https://${sales.slug}.${ROOT_DOMAIN}${path}${search}`);
  }

  return <>{children}</>;
}
