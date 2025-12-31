import { NextRequest } from "next/server";
import { createApiResponder } from "../../../../../../lib/observability";
import { createPerfTimer } from "../../../../../../lib/perf";
import { getPublicSalesInitial } from "../../../../../../lib/public-sales-initial";

export async function GET(req: NextRequest, context: { params: Promise<{ salesSlug: string }> }) {
  const api = createApiResponder(req);
  const { salesSlug } = await context.params;
  const url = new URL(req.url);

  const perf = createPerfTimer("GET /api/public/sales/[salesSlug]/initial", { salesSlug });
  perf.mark("start");

  const payload = await getPublicSalesInitial({
    salesSlug,
    limitParam: url.searchParams.get("limit"),
    cursorParam: url.searchParams.get("cursor"),
    conditionParam: url.searchParams.get("condition"),
    powertrainParam: url.searchParams.get("powertrain")
  });

  if (!payload) {
    perf.done({ status: 404 });
    return api.json({ error: "Not found" }, { status: 404 });
  }

  perf.done({ status: 200, cars: payload.cars.length });
  return api.json(payload, {
    status: 200,
    headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" }
  });
}

