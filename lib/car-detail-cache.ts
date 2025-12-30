import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

export const getCarDetailById = unstable_cache(
  async (carId: number) => {
    if (!Number.isInteger(carId) || carId <= 0) return null;
    return prisma.car.findUnique({
      where: { id: carId },
      include: {
        sales: true,
        images: { orderBy: { order: "asc" } }
      }
    });
  },
  ["car-detail-by-id"],
  { revalidate: 60 }
);

export const getOtherCarsBySales = unstable_cache(
  async (salesId: number, excludeCarId: number) => {
    if (!Number.isInteger(salesId) || salesId <= 0) return [];
    if (!Number.isInteger(excludeCarId) || excludeCarId <= 0) return [];

    return prisma.car.findMany({
      where: {
        salesId,
        isAvailable: true,
        id: { not: excludeCarId }
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        brand: true,
        model: true,
        year: true,
        name: true,
        priceOtr: true,
        promoEnabled: true,
        promoLabel: true,
        promoText: true,
        promoPrice: true,
        promoStartAt: true,
        promoEndAt: true,
        imageUrl: true,
        images: { take: 1, orderBy: { order: "asc" }, select: { url: true } }
      }
    });
  },
  ["car-other-by-sales"],
  { revalidate: 120 }
);
