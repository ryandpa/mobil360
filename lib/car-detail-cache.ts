import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

export async function getCarDetailById(carId: number) {
  if (!Number.isInteger(carId) || carId <= 0) return null;
  const fn = unstable_cache(
    async () => {
      return prisma.car.findUnique({
        where: { id: carId },
        include: {
          sales: true,
          images: { orderBy: { order: "asc" } }
        }
      });
    },
    ["car-detail-by-id", String(carId)],
    { revalidate: 60, tags: [`car:${carId}`] }
  );
  return fn();
}

export async function getOtherCarsBySales(salesId: number, excludeCarId: number) {
  if (!Number.isInteger(salesId) || salesId <= 0) return [];
  if (!Number.isInteger(excludeCarId) || excludeCarId <= 0) return [];

  const fn = unstable_cache(
    async () => {
      return prisma.car.findMany({
        where: {
          salesId,
          isAvailable: true,
          id: { not: excludeCarId }
        },
        orderBy: [{ promoEnabled: "desc" }, { updatedAt: "desc" }],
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
    ["car-other-by-sales", String(salesId), String(excludeCarId)],
    { revalidate: 120, tags: [`sales:${salesId}`] }
  );
  return fn();
}
