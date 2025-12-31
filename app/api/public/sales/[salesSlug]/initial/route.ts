import { NextRequest } from "next/server";
import { createApiResponder } from "../../../../../../lib/observability";
import { createPerfTimer } from "../../../../../../lib/perf";
import { getPublicSalesInitial } from "../../../../../../lib/public-sales-initial";
import { ttlGet, ttlSet } from "../../../../../../lib/ttl-cache";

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
  const cached = ttlGet<any>(cacheKey);
  if (cached) {
    perf.done({ status: 200, cached: 1 });
    return api.json(
      { ok: true, data: cached },
      { status: 200, headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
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

    ttlSet(cacheKey, payload, 60_000);
    perf.done({ status: 200, cars: payload.cars.length, cached: 0 });
    return api.json(
      { ok: true, data: payload },
      { status: 200, headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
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
