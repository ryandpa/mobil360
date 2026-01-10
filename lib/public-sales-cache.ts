import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import type { PlanId } from "./planConfig";

export const getPublicSalesBase = unstable_cache(
  async (salesSlug: string) => {
    const slug = salesSlug.trim().toLowerCase();
    if (!slug) return null;

    return prisma.sales.findFirst({
      where: { slug, paymentStatus: "paid", isEnabled: true },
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
        planExpiresAt: true,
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

export async function getPublicSalesTestimonials(salesId: number) {
  if (!Number.isInteger(salesId) || salesId <= 0) return [];

  return unstable_cache(
    async () => {
      return prisma.testimonial.findMany({
        where: { salesId, isUsed: true, isVisible: true },
        orderBy: { createdAt: "desc" },
        select: { id: true, photoUrl: true, customerName: true, rating: true, message: true, createdAt: true }
      });
    },
    [`sales-${salesId}-testimonials-data`],
    {
      revalidate: 1,
      tags: [`sales-${salesId}-testimonials`]
    }
  )();
}

export async function getPublicSalesTestimonialsCount(salesId: number) {
  if (!Number.isInteger(salesId) || salesId <= 0) return 0;

  return unstable_cache(
    async () => {
      return prisma.testimonial.count({
        where: { salesId, isUsed: true, isVisible: true }
      });
    },
    [`sales-${salesId}-testimonials-count`],
    {
      revalidate: 1,
      tags: [`sales-${salesId}-testimonials`]
    }
  )();
}

export const getPublicCarsCount = unstable_cache(
  async (salesId: number) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return 0;
    return prisma.car.count({ where: { salesId, isAvailable: true } });
  },
  ["public-sales-cars-count"],
  { revalidate: 120 }
);

function promoActiveWhere(now: Date) {
  return {
    promoEnabled: true,
    // promoPrice: { gt: 0 }, // Allow 0 or null for badge-only promos
    OR: [{ promoStartAt: null }, { promoStartAt: { lte: now } }],
    AND: [{ OR: [{ promoEndAt: null }, { promoEndAt: { gt: now } }] }]
  } as const;
}

export const getPublicActivePromoCarsCount = unstable_cache(
  async (salesId: number, planId: PlanId) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return 0;
    if (planId !== "business" && planId !== "enterprise") return 0;
    const now = new Date();
    return (prisma.car as any).count({
      where: { salesId, isAvailable: true, ...promoActiveWhere(now) }
    }) as Promise<number>;
  },
  ["public-sales-active-promo-cars-count"],
  { revalidate: 60 }
);

export const getPublicActivePromoCars = unstable_cache(
  async (salesId: number, planId: PlanId) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return [];
    if (planId !== "business" && planId !== "enterprise") return [];
    const now = new Date();
    return (prisma.car as any).findMany({
      where: { salesId, isAvailable: true, ...promoActiveWhere(now) },
      orderBy: [{ promoEndAt: "asc" }, { updatedAt: "desc" }],
      take: 8,
      select: {
        id: true,
        brand: true,
        model: true,
        name: true,
        year: true,
        priceOtr: true,
        promoLabel: true,
        promoText: true,
        promoPrice: true,
        promoStartAt: true,
        promoEndAt: true,
        imageUrl: true,
        images: { take: 1, orderBy: { order: "asc" }, select: { url: true } }
      }
    }) as Promise<any[]>;
  },
  ["public-sales-active-promo-cars"],
  { revalidate: 60 }
);
