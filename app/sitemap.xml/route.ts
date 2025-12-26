import { NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";
import { siteConfig } from "../../lib/seo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function xmlResponse(xml: string) {
  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400"
    }
  });
}

async function getLastModSales() {
  const latest = await prisma.sales.findFirst({
    orderBy: { updatedAt: "desc" },
    select: { updatedAt: true, createdAt: true }
  });
  return latest?.updatedAt?.toISOString() ?? latest?.createdAt?.toISOString() ?? new Date().toISOString();
}

async function getLastModCars() {
  const latest = await prisma.car.findFirst({
    orderBy: { updatedAt: "desc" },
    select: { updatedAt: true, createdAt: true }
  });
  return latest?.updatedAt?.toISOString() ?? latest?.createdAt?.toISOString() ?? new Date().toISOString();
}

export async function GET() {
  const base = siteConfig.baseUrl.replace(/\/+$/, "");
  const salesLastmod = await getLastModSales();
  const carsLastmod = await getLastModCars();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${base}/sitemap-sales.xml</loc>
    <lastmod>${salesLastmod}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${base}/sitemap-cars.xml</loc>
    <lastmod>${carsLastmod}</lastmod>
  </sitemap>
</sitemapindex>`;

  return xmlResponse(xml);
}
