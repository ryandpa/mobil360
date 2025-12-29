import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

export const getPublicSalesBase = unstable_cache(
  async (salesSlug: string) => {
    const slug = salesSlug.trim().toLowerCase();
    if (!slug) return null;

    return prisma.sales.findFirst({
      where: { slug, paymentStatus: "paid" },
      select: {
        id: true,
        name: true,
        city: true,
        dealership: true,
        bio: true,
        photoUrl: true,
        whatsapp: true,
        phone: true,
        slug: true,
        plan: true,
        _count: { select: { promos: true, testimonials: true } }
      }
    });
  },
  ["public-sales-base"],
  { revalidate: 60 }
);

export const getPublicSalesPromos = unstable_cache(
  async (salesId: number) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return [];
    return prisma.promo.findMany({
      where: { salesId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, description: true, validUntil: true, createdAt: true }
    });
  },
  ["public-sales-promos"],
  { revalidate: 300 }
);

export const getPublicSalesTestimonials = unstable_cache(
  async (salesId: number) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return [];
    return prisma.testimonial.findMany({
      where: { salesId },
      orderBy: { createdAt: "desc" },
      select: { id: true, photoUrl: true, customerName: true, rating: true, message: true, createdAt: true }
    });
  },
  ["public-sales-testimonials"],
  { revalidate: 300 }
);

export const getPublicCarsCount = unstable_cache(
  async (salesId: number) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return 0;
    return prisma.car.count({ where: { salesId, isAvailable: true } });
  },
  ["public-sales-cars-count"],
  { revalidate: 120 }
);

