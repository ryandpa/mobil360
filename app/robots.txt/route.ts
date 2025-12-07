import { NextResponse } from "next/server";
import { siteConfig } from "../../lib/seo";

export async function GET() {
  const base = siteConfig.baseUrl.replace(/\/+$/, "");
  const body = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${base}/sitemap.xml`
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400"
    }
  });
}
