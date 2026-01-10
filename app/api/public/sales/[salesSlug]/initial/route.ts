import { NextRequest } from "next/server";
import { createApiResponder } from "../../../../../../lib/observability";
import { createPerfTimer } from "../../../../../../lib/perf";
import { getPublicSalesInitial } from "../../../../../../lib/public-sales-initial";
import { ttlGet, ttlSet } from "../../../../../../lib/ttl-cache";
import { prisma } from "../../../../../../lib/prisma";
import type { PlanId } from "../../../../../../lib/planConfig";

const DEFAULT_S_MAXAGE_SECONDS = 60;

type CachedInitial = {
  payload: any;
  cachedAtMs: number;
  sMaxageSeconds: number;
};

function clampSMaxageSeconds(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return 1;
  return Math.max(1, Math.min(DEFAULT_S_MAXAGE_SECONDS, Math.floor(seconds)));
}

function cacheControlHeader(sMaxageSeconds: number) {
  const s = clampSMaxageSeconds(sMaxageSeconds);
  return `public, s-maxage=${s}, stale-while-revalidate=0`;
}

async function computePromoAwareSMaxageSeconds(salesId: number, planId: PlanId, now: Date) {
  if (!Number.isInteger(salesId) || salesId <= 0) return DEFAULT_S_MAXAGE_SECONDS;
  if (planId !== "business" && planId !== "enterprise") return DEFAULT_S_MAXAGE_SECONDS;

  const nowMs = now.getTime();
  if (!Number.isFinite(nowMs)) return DEFAULT_S_MAXAGE_SECONDS;

  const [nextStartAgg, nextEndAgg] = await Promise.all([
    prisma.car.aggregate({
      where: {
        salesId,
        isAvailable: true,
        promoEnabled: true,
        // promoPrice: { gt: 0 },
        promoStartAt: { gt: now }
      },
      _min: { promoStartAt: true }
    }),
    prisma.car.aggregate({
      where: {
        salesId,
        isAvailable: true,
        promoEnabled: true,
        // promoPrice: { gt: 0 },
        promoEndAt: { gt: now },
        OR: [{ promoStartAt: null }, { promoStartAt: { lte: now } }]
      },
      _min: { promoEndAt: true }
    })
  ]);

  const nextStart = nextStartAgg?._min?.promoStartAt ?? null;
  const nextEnd = nextEndAgg?._min?.promoEndAt ?? null;

  const boundaryMs = Math.min(
    ...(Array.from([nextStart, nextEnd])
      .filter(Boolean)
      .map((d) => (d instanceof Date ? d.getTime() : NaN))
      .filter((ms) => Number.isFinite(ms)) as number[])
  );

  if (!Number.isFinite(boundaryMs)) return DEFAULT_S_MAXAGE_SECONDS;

  const secondsUntilBoundary = Math.ceil((boundaryMs - nowMs) / 1000);
  if (!Number.isFinite(secondsUntilBoundary) || secondsUntilBoundary <= 0) return 1;
  return clampSMaxageSeconds(secondsUntilBoundary);
}

export async function GET(req: NextRequest, context: { params: Promise<{ salesSlug: string }> }) {
  const api = createApiResponder(req);
  const { salesSlug } = await context.params;
  const url = new URL(req.url);

  const perf = createPerfTimer("GET /api/public/sales/[salesSlug]/initial", { salesSlug });
  perf.mark("start");

  const limitParam = url.searchParams.get("limit");
  const cursorParam = url.searchParams.get("cursor");
  const conditionParam = url.searchParams.get("condition");
  const powertrainParam = url.searchParams.get("powertrain");

  const cacheKey = `pub:init:${salesSlug}:l=${limitParam ?? ""}:c=${cursorParam ?? ""}:cond=${conditionParam ?? ""}:pwr=${powertrainParam ?? ""}`;
  const cached = ttlGet<CachedInitial>(cacheKey);
  if (cached?.payload) {
    const remainingSeconds = clampSMaxageSeconds(
      cached.sMaxageSeconds - Math.floor((Date.now() - cached.cachedAtMs) / 1000)
    );
    perf.done({ status: 200, cached: 1 });
    return api.json(
      { ok: true, data: cached.payload },
      { status: 200, headers: { "Cache-Control": cacheControlHeader(remainingSeconds) } }
    );
  }

  try {
    const payload = await getPublicSalesInitial({
      salesSlug,
      limitParam,
      cursorParam,
      conditionParam,
      powertrainParam
    });

    if (!payload) {
      perf.done({ status: 404 });
      return api.json({ ok: false, error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });
    }

    const planId = payload?.sales?.plan as PlanId;
    const now = new Date();
    const sMaxageSeconds = await computePromoAwareSMaxageSeconds(payload.sales.id, planId, now);

    ttlSet(cacheKey, { payload, cachedAtMs: Date.now(), sMaxageSeconds }, sMaxageSeconds * 1000);
    perf.done({ status: 200, cars: payload.cars.length, cached: 0 });
    return api.json(
      { ok: true, data: payload },
      { status: 200, headers: { "Cache-Control": cacheControlHeader(sMaxageSeconds) } }
    );
  } catch (err: any) {
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.error("[api] public sales initial error", { salesSlug, error: err });
    }
    perf.done({ status: 500 });
    return api.json(
      { ok: false, error: { code: "SERVER_ERROR", message: "Server error" } },
      { status: 500, headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=60" } }
    );
  }
}
