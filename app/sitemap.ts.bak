import { MetadataRoute } from "next";
import { prisma } from "../lib/prisma";
import { siteConfig } from "../lib/seo";
import { toSlug } from "../lib/slug";

export const revalidate = 3600; // Revalidate every hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = siteConfig.baseUrl;

    // 1. Static Routes
    const routes: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: new Date(),
            changeFrequency: "daily",
            priority: 1
        },
        {
            url: `${baseUrl}/explore`,
            lastModified: new Date(),
            changeFrequency: "daily",
            priority: 0.8
        }
    ];

    // 2. Fetch All Active Sales (Dealers)
    // 2. Fetch All Active Sales (Dealers)
    /*
    const allSales = await prisma.sales.findMany({
        where: { isEnabled: true },
        select: { slug: true, updatedAt: true }
    });

    const salesRoutes: MetadataRoute.Sitemap = allSales.map((sales) => ({
        url: `${baseUrl}/sales/${sales.slug}`,
        lastModified: sales.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7
    }));
    */

    // 3. Fetch All Available Cars
    /*
    const allCars = await prisma.car.findMany({
        where: { isAvailable: true },
        select: {
            id: true,
            brand: true,
            model: true,
            year: true,
            name: true,
            updatedAt: true,
            sales: {
                select: {
                    city: true
                }
            }
        },
        orderBy: { updatedAt: "desc" },
        take: 5000 // Limit to prevent massive build times, adjustable
    });

    const carRoutes: MetadataRoute.Sitemap = allCars.map((car) => {
        const slug = toSlug(`${car.brand} ${car.name} ${car.model} ${car.year} ${car.sales?.city ?? ""}`);
        return {
            url: `${baseUrl}/car/${car.id}-${slug}`,
            lastModified: car.updatedAt,
            changeFrequency: "daily",
            priority: 0.9
        };
    });
    */

    return [...routes]; // Temporary fix for build error


}
