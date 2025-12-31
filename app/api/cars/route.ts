import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { carSchema } from "../../../lib/validation";
import { getPlanConfigForSales } from "../../../lib/planConfig";
import { getMaxCarImagesForSales } from "../../../lib/planImages";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";
import type { Prisma } from "@prisma/client";
import { revalidateTag } from "next/cache";
import { Powertrain } from "@prisma/client";

function parseDateTimeOrNull(value: unknown) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isFinite(d.getTime()) ? d : null;
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cars = await prisma.car.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      brand: true,
      model: true,
      year: true,
      priceOtr: true,
      transmission: true,
      isAvailable: true
    }
  });

  return api.json(cars, {
    status: 200,
    headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" }
  });
}

export async function POST(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);

  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const parsed = carSchema.safeParse(body);
  if (!parsed.success) {
    return api.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const promoStartAt = parseDateTimeOrNull(parsed.data.promoStartAt);
  const promoEndAt = parseDateTimeOrNull(parsed.data.promoEndAt);
  if (typeof parsed.data.promoStartAt === "string" && parsed.data.promoStartAt.trim() && !promoStartAt) {
    return api.json({ error: "Tanggal mulai promo tidak valid" }, { status: 400 });
  }
  if (typeof parsed.data.promoEndAt === "string" && parsed.data.promoEndAt.trim() && !promoEndAt) {
    return api.json({ error: "Tanggal berakhir promo tidak valid" }, { status: 400 });
  }
  if (promoStartAt && promoEndAt && promoEndAt.getTime() <= promoStartAt.getTime()) {
    return api.json({ error: "Tanggal berakhir promo harus setelah tanggal mulai" }, { status: 400 });
  }
  if (typeof parsed.data.promoPrice === "number" && parsed.data.promoPrice > parsed.data.priceOtr) {
    return api.json({ error: "Harga promo harus lebih kecil atau sama dengan harga OTR" }, { status: 400 });
  }

  const data = {
    ...parsed.data,
    engineCapacityCc:
      parsed.data.powertrain === Powertrain.LISTRIK ? null : parsed.data.engineCapacityCc ?? null,
    promoStartAt,
    promoEndAt
  };

  const salesId =
    session.user.role === "admin" && body.salesId
      ? Number(body.salesId)
      : session.user.salesId!;

  if (!salesId) {
    return api.json({ error: "salesId is required" }, { status: 400 });
  }

  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) {
    return api.json({ error: "Sales not found" }, { status: 404 });
  }

  const planConfig = getPlanConfigForSales(sales);
  const promoAllowed = Boolean(planConfig.canUsePromos);

  if (!promoAllowed) {
    (data as any).promoEnabled = false;
    (data as any).promoLabel = null;
    (data as any).promoText = null;
    (data as any).promoPrice = null;
    (data as any).promoStartAt = null;
    (data as any).promoEndAt = null;
  } else if (!(data as any).promoEnabled) {
    (data as any).promoLabel = null;
    (data as any).promoText = null;
    (data as any).promoPrice = null;
    (data as any).promoStartAt = null;
    (data as any).promoEndAt = null;
  }
  const activeCars = await prisma.car.count({
    where: { salesId, isAvailable: true }
  });

  if (activeCars >= planConfig.maxCars) {
    return api.json(
      { error: "Car limit reached for your plan. Please upgrade your plan." },
      { status: 403 }
    );
  }

  const images: { url: string }[] = body.images || [];
  const maxImages = getMaxCarImagesForSales(sales);

  if (images.length > maxImages) {
    return api.json(
      { error: `You reached the image limit (${maxImages}) for your plan.` },
      { status: 400 }
    );
  }

  const car = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const createdCar = await tx.car.create({
      data: {
        ...(data as any),
        salesId
      }
    });

    if (images.length) {
      await tx.carImage.createMany({
        data: images.slice(0, maxImages).map((img, idx) => ({
          carId: createdCar.id,
          url: img.url,
          order: idx
        }))
      });
    }

    const imgs = await tx.carImage.findMany({
      where: { carId: createdCar.id },
      orderBy: { order: "asc" }
    });

    return { ...createdCar, images: imgs };
  });

  revalidateTag(`sales:${salesId}`, "default");

  return api.json(car, { status: 201 });
}
