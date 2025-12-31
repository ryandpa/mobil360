import { NextRequest } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { createApiResponder } from "../../../../../../lib/observability";
import { parsePowertrain, parseVehicleCondition } from "../../../../../../lib/car-enums";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 24;

function clampLimit(limitParam: string | null) {
  const n = Number(limitParam);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.floor(n), MAX_LIMIT);
}

type Cursor = { createdAtMs: number; id: number };

function parseCursor(raw: string | null): Cursor | null {
  if (!raw) return null;
  const parts = raw.split("_");
  if (parts.length !== 2) return null;
  const createdAtMs = Number(parts[0]);
  const id = Number(parts[1]);
  if (!Number.isInteger(createdAtMs) || createdAtMs <= 0) return null;
  if (!Number.isInteger(id) || id <= 0) return null;
  return { createdAtMs, id };
}

function makeCursor(createdAt: Date, id: number) {
  return `${createdAt.getTime()}_${id}`;
}

export async function GET(req: NextRequest, context: { params: Promise<{ salesSlug: string }> }) {
  const api = createApiResponder(req);
  const startTotal = performance.now();

  const { salesSlug } = await context.params;
  const url = new URL(req.url);

  const limit = clampLimit(url.searchParams.get("limit"));
  const cursor = parseCursor(url.searchParams.get("cursor"));
  const conditionParam = url.searchParams.get("condition");
  const powertrainParam = url.searchParams.get("powertrain");

  const condition = parseVehicleCondition(conditionParam ?? undefined) ?? null;
  const powertrain = parsePowertrain(powertrainParam ?? undefined) ?? null;

  const sales = await prisma.sales.findFirst({
    where: { slug: salesSlug, paymentStatus: "paid", isEnabled: true },
    select: { id: true }
  });

  if (!sales) {
    return api.json({ error: "Not found" }, { status: 404 });
  }

  const startDb = performance.now();
  const itemsPlusOne = await (prisma.car as any).findMany({
    where: {
      salesId: sales.id,
      isAvailable: true,
      ...(condition ? { vehicleCondition: condition } : {}),
      ...(powertrain ? { powertrain } : {}),
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: new Date(cursor.createdAtMs) } },
              { createdAt: new Date(cursor.createdAtMs), id: { lt: cursor.id } }
            ]
          }
        : {})
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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
  }) as any[];
  const dbMs = performance.now() - startDb;

  const hasMore = itemsPlusOne.length > limit;
  const page = hasMore ? itemsPlusOne.slice(0, limit) : itemsPlusOne;
  const last = page[page.length - 1];
  const resolvedNextCursor = hasMore && last ? makeCursor(last.createdAt, last.id) : null;

  const items = page.map(({ createdAt, ...rest }) => rest);

  const totalMs = performance.now() - startTotal;

  if (process.env.PERF_LOG === "1") {
    // eslint-disable-next-line no-console
    console.log("[perf] GET /api/public/sales/[salesSlug]/cars", {
      salesSlug,
      limit,
      cursor: cursor ? "1" : "0",
      condition: condition ?? "ALL",
      powertrain: powertrain ?? "ALL",
      count: items.length,
      db_ms: Math.round(dbMs),
      total_ms: Math.round(totalMs)
    });
  }

  return api.json(
    { items, nextCursor: resolvedNextCursor },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300"
      }
    }
  );
}
