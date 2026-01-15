import { MetadataRoute } from "next";
import { siteConfig } from "../lib/seo";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: ["/api/", "/dashboard/", "/auth/"]
        },
        sitemap: `${siteConfig.baseUrl}/sitemap.xml`
    };
}
