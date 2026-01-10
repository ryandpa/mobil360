import { prisma } from "./prisma";
import { parsePowertrain, parseVehicleCondition } from "./car-enums";
import { getEffectivePlan } from "./planConfig";

type Cursor = { id: number };

function clampLimit(limitParam: string | null, defaultLimit = 24, maxLimit = 24) {
  const n = Number(limitParam);
  if (!Number.isFinite(n) || n <= 0) return defaultLimit;
  return Math.min(Math.floor(n), maxLimit);
}

function parseCursor(raw: string | null): Cursor | null {
  if (!raw) return null;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return { id };
}

function makeCursor(createdAt: Date, id: number) {
  return String(id);
}

import { unstable_cache } from "next/cache";

// Internal function doing the actual DB work (renamed from original export)
async function getPublicSalesInitialDb(params: {
  salesSlug: string;
  limitParam?: string | null;
  cursorParam?: string | null;
  conditionParam?: string | null;
  powertrainParam?: string | null;
}) {
  const limit = clampLimit(params.limitParam ?? null);
  const cursor = parseCursor(params.cursorParam ?? null);
  const condition = parseVehicleCondition(params.conditionParam ?? undefined) ?? null;
  const powertrain = parsePowertrain(params.powertrainParam ?? undefined) ?? null;

  const sales = await prisma.sales.findFirst({
    where: { slug: params.salesSlug, paymentStatus: "paid", isEnabled: true },
    select: {
      id: true,
      name: true,
      slug: true,
      city: true,
      dealership: true,
      bio: true,
      photoUrl: true,
      whatsapp: true,
      phone: true,
      plan: true,
      planExpiresAt: true,
      _count: { select: { promos: true, testimonials: true } }
    }
  });

  if (!sales) return null;

  const planId = getEffectivePlan(sales as any);
  const canUsePromos = planId === "business" || planId === "enterprise";

  const promoActiveWhere = (now: Date) => ({
    promoEnabled: true,
    // promoPrice: { gt: 0 },
    OR: [{ promoStartAt: null }, { promoStartAt: { lte: now } }],
    AND: [{ OR: [{ promoEndAt: null }, { promoEndAt: { gt: now } }] }]
  });

  const { totalCars, promoCarsCount, itemsPlusOne } = await prisma.$transaction(async (tx) => {
    const baseWhere = {
      salesId: sales.id,
      isAvailable: true,
      ...(condition ? { vehicleCondition: condition } : {}),
      ...(powertrain ? { powertrain } : {})
    };

    const totalCars = await tx.car.count({ where: { salesId: sales.id, isAvailable: true } });
    const promoCarsCount = canUsePromos
      ? await (tx.car as any).count({
        where: {
          salesId: sales.id,
          isAvailable: true,
          ...(promoActiveWhere(new Date()) as any)
        }
      })
      : 0;

    const itemsPlusOne = (await (tx.car as any).findMany({
      where: baseWhere,
      orderBy: [
        { promoEnabled: "desc" },
        { createdAt: "desc" },
        { id: "desc" }
      ],
      cursor: cursor ? { id: cursor.id } : undefined,
      skip: cursor ? 1 : 0,
      take: limit + 1,
      select: {
        id: true,
        name: true,
        brand: true,
        model: true,
        year: true,
        priceOtr: true,
        promoEnabled: true,
        promoLabel: true,
        promoText: true,
        promoPrice: true,
        promoStartAt: true,
        promoEndAt: true,
        vehicleCondition: true,
        powertrain: true,
        mileageKm: true,
        engineCapacityCc: true,
        transmission: true,
        passengerCount: true,
        color: true,
        imageUrl: true,
        isAvailable: true,
        createdAt: true,
        images: {
          orderBy: { order: "asc" },
          take: 1,
          select: { id: true, url: true, order: true }
        }
      }
    })) as any[];
    return { totalCars, promoCarsCount, itemsPlusOne };
  });

  const hasMore = itemsPlusOne.length > limit;
  const page = hasMore ? itemsPlusOne.slice(0, limit) : itemsPlusOne;
  const last = page[page.length - 1];
  const nextCursor = hasMore && last ? makeCursor(last.createdAt, last.id) : null;
  const cars = page.map((row: any) => {
    const { createdAt, promoStartAt, promoEndAt, ...rest } = row;
    return {
      ...rest,
      promoStartAt: promoStartAt ? new Date(promoStartAt).toISOString() : null,
      promoEndAt: promoEndAt ? new Date(promoEndAt).toISOString() : null
    };
  });

  return {
    sales: {
      id: sales.id,
      name: sales.name,
      slug: sales.slug,
      city: sales.city,
      dealership: sales.dealership,
      bio: sales.bio,
      photoUrl: sales.photoUrl,
      whatsapp: sales.whatsapp,
      phone: sales.phone,
      plan: planId,
      planExpiresAt: sales.planExpiresAt ? sales.planExpiresAt.toISOString() : null,
      promosCount: sales._count.promos,
      testimonialsCount: sales._count.testimonials
    },
    cars,
    nextCursor,
    totalCars,
    promoCarsCount
  };
}

// Exported cached version
export async function getPublicSalesInitial(params: {
  salesSlug: string;
  limitParam?: string | null;
  cursorParam?: string | null;
  conditionParam?: string | null;
  powertrainParam?: string | null;
}) {
  const cacheKey = [
    "public-sales-initial",
    params.salesSlug,
    params.limitParam ?? "default",
    params.cursorParam ?? "start",
    params.conditionParam ?? "all",
    params.powertrainParam ?? "all"
  ];

  return unstable_cache(
    async () => getPublicSalesInitialDb(params),
    cacheKey,
    { revalidate: 60, tags: [`sales:${params.salesSlug}`] }
  )();
}
