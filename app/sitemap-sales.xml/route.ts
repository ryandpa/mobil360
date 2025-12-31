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
    where: { paymentStatus: "paid", isEnabled: true },
    select: { slug: true, updatedAt: true, createdAt: true },
    orderBy: { updatedAt: "desc" }
  });

  const entries: string[] = [];

  for (const sales of salesList) {
    const lastmod = (sales.updatedAt || sales.createdAt)?.toISOString() || new Date().toISOString();
    const ROOT_DOMAIN = process.env.ROOT_DOMAIN ?? "mobilhub.id";
    entries.push(`<url>
      <loc>https://${sales.slug}.${ROOT_DOMAIN}/</loc>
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
