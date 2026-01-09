import { NextResponse } from "next/server";
import { absoluteUrl } from "../../lib/seo";
import { prisma } from "../../lib/prisma";
import { toSlug } from "../../lib/slug";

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
  const cars = await prisma.car.findMany({
    select: { id: true, name: true, brand: true, model: true, year: true, updatedAt: true, createdAt: true, sales: { select: { city: true } } }
  });

  const entries: string[] = cars.map((car) => {
    const lastmod = (car.updatedAt || car.createdAt)?.toISOString() || new Date().toISOString();
    const slug = toSlug(`${car.brand ?? ""} ${car.name ?? ""} ${car.model ?? ""} ${car.year ?? ""} ${car.sales?.city ?? ""}`);
    const loc = absoluteUrl(`/car/${car.id}-${slug}`);
    return `<url>
  <loc>${loc}</loc>
  <lastmod>${lastmod}</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.6</priority>
</url>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`;

  return xmlResponse(xml);
}
