import { NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";
import { absoluteUrl } from "../../lib/seo";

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

export async function GET() {
  const salesList = await prisma.sales.findMany({
    select: { slug: true, updatedAt: true, createdAt: true },
    orderBy: { updatedAt: "desc" }
  });

  const entries: string[] = [];

  // Root/landing page
  entries.push(`<url>
  <loc>${absoluteUrl("/")}</loc>
  <lastmod>${new Date().toISOString()}</lastmod>
  <changefreq>daily</changefreq>
  <priority>1.0</priority>
</url>`);

  for (const sales of salesList) {
    const lastmod = (sales.updatedAt || sales.createdAt)?.toISOString() || new Date().toISOString();
    entries.push(`<url>
  <loc>${absoluteUrl(`/${sales.slug}`)}</loc>
  <lastmod>${lastmod}</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.8</priority>
</url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`;

  return xmlResponse(xml);
}
