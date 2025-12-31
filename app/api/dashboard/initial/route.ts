import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { getEffectivePlan, getPlanConfigForSales, PLAN_CONFIGS } from "../../../../lib/planConfig";
import { ttlGet, ttlSet } from "../../../../lib/ttl-cache";
import { createDashPerfTimer } from "../../../../lib/dash-perf";

type PageKind = "overview" | "cars";

function parsePage(raw: string | null): PageKind {
  if (raw === "cars") return "cars";
  return "overview";
}

function toIntOrNull(value: unknown) {
  const n = typeof value === "number" ? value : Number(String(value ?? ""));
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const url = new URL(req.url);
  const page = parsePage(url.searchParams.get("page"));

  const perf = createDashPerfTimer("GET /api/dashboard/initial", { page });
  perf.mark("start");

  const session = await getServerSession(authOptions);
  if (!session?.user) return api.json({ ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 401 });

  const me = {
    id: toIntOrNull((session.user as any).id),
    role: (session.user as any).role ?? null,
    salesId: toIntOrNull((session.user as any).salesId)
  };

  const isAdmin = session.user.role === "admin" || session.user.role === "owner";
  const salesId = isAdmin ? undefined : session.user.salesId ?? undefined;
  if (!isAdmin && !salesId) return api.json({ ok: false, error: { code: "FORBIDDEN", message: "Forbidden" } }, { status: 403 });

  const whereBySales = salesId ? { salesId } : {};

  const cacheKey = `dash:init:${page}:role=${session.user.role}:salesId=${salesId ?? "all"}:userId=${me.id ?? "x"}`;
  const cached = ttlGet<any>(cacheKey);
  if (cached) {
    perf.done({ status: 200, cached: 1 });
    return api.json({ ok: true, data: cached }, { status: 200, headers: { "Cache-Control": "private, no-store" } });
  }

  perf.mark("db:start");
  try {
    const { carsCount, promosCount, testimonialsCount, leads, sales, cars } = await prisma.$transaction(async (tx) => {
      const carsCount = await tx.car.count({ where: whereBySales });
      const promosCount = await tx.promo.count({ where: whereBySales });
      const testimonialsCount = await tx.testimonial.count({ where: whereBySales });
      const leads = await tx.lead.findMany({
        where: {
          ...whereBySales,
          NOT: { source: { startsWith: "WA_CLICK:" } }
        },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          phone: true,
          carInterest: true,
          message: true,
          createdAt: true
        }
      });
      const sales = salesId
        ? await tx.sales.findUnique({
            where: { id: salesId },
            select: { id: true, slug: true, plan: true, planExpiresAt: true }
          })
        : null;
      const cars =
        page === "cars"
          ? await tx.car.findMany({
              where: whereBySales,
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
            })
          : null;
      return { carsCount, promosCount, testimonialsCount, leads, sales, cars };
    });
    perf.mark("db:done");

    const planConfig = sales ? getPlanConfigForSales(sales as any) : null;
    const effectivePlan = sales ? getEffectivePlan(sales as any) : null;
    const isExpired = sales?.planExpiresAt ? new Date(sales.planExpiresAt) < new Date() : false;

    const data = {
      me,
      stats: {
        counts: {
          cars: carsCount,
          promos: promosCount,
          testimonials: testimonialsCount
        },
        sales: sales
          ? {
              id: sales.id,
              slug: sales.slug,
              plan: sales.plan,
              planExpiresAt: sales.planExpiresAt ? new Date(sales.planExpiresAt).toISOString() : null
            }
          : null,
        plan:
          sales && planConfig && effectivePlan
            ? {
                effectivePlan,
                label: PLAN_CONFIGS[effectivePlan].label,
                isExpired,
                maxCars: planConfig.maxCars,
                maxTestimonials: planConfig.maxTestimonials,
                canUsePromos: planConfig.canUsePromos,
                canUseCustomSubdomain: planConfig.canUseCustomSubdomain
              }
            : null,
        leads: leads.map((l: any) => ({
          id: l.id,
          name: l.name,
          phone: l.phone,
          carInterest: l.carInterest ?? null,
          message: l.message ?? null,
          createdAt: l.createdAt.toISOString()
        }))
      },
      ...(page === "cars" ? { cars } : {})
    };

    ttlSet(cacheKey, data, 60_000);
    perf.done({ status: 200, cached: 0 });
    return api.json({ ok: true, data }, { status: 200, headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.error("[api] dashboard initial error", { page, error: err });
    }
    perf.done({ status: 500 });
    return api.json({ ok: false, error: { code: "SERVER_ERROR", message: "Server error" } }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
