import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { getEffectivePlan, getPlanConfigForSales, PLAN_CONFIGS } from "../../../../lib/planConfig";

function isTransientDbError(err: unknown) {
  const msg = typeof (err as any)?.message === "string" ? (err as any).message : "";
  return (
    msg.includes("Unable to start a transaction") ||
    msg.includes("Transaction API error") ||
    msg.toLowerCase().includes("connection pool") ||
    msg.toLowerCase().includes("too many connections") ||
    msg.toLowerCase().includes("timeout")
  );
}

async function withRetryOnce<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (err) {
    if (!isTransientDbError(err)) throw err;
    await new Promise((r) => setTimeout(r, 200));
    return await fn();
  }
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const startedAt = performance.now();
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

    const isAdmin = session.user.role === "admin" || session.user.role === "owner";
    const salesId = isAdmin ? undefined : session.user.salesId ?? undefined;
    if (!isAdmin && !salesId) return api.json({ error: "Forbidden" }, { status: 403 });

    const whereBySales = salesId ? { salesId } : {};
    const carsCount = await withRetryOnce(() => prisma.car.count({ where: whereBySales }));
    const promosCount = await withRetryOnce(() => prisma.promo.count({ where: whereBySales }));
    const testimonialsCount = await withRetryOnce(() => prisma.testimonial.count({ where: whereBySales }));
    const leads = await withRetryOnce(() =>
      prisma.lead.findMany({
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
      })
    );
    const sales = salesId
      ? await withRetryOnce(() =>
          prisma.sales.findUnique({
            where: { id: salesId },
            select: { id: true, slug: true, plan: true, planExpiresAt: true }
          })
        )
      : null;

    const planConfig = sales ? getPlanConfigForSales(sales as any) : null;
    const effectivePlan = sales ? getEffectivePlan(sales as any) : null;
    const isExpired = sales?.planExpiresAt ? new Date(sales.planExpiresAt) < new Date() : false;

    if (process.env.NODE_ENV === "development") {
      const dur = performance.now() - startedAt;
      console.log(`[dash:stats] requestId=${api.requestId} role=${session.user.role} salesId=${salesId ?? "all"} dur=${dur.toFixed(1)}ms`);
    }

    return api.json(
      {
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
        leads: leads.map((l) => ({
          id: l.id,
          name: l.name,
          phone: l.phone,
          carInterest: l.carInterest ?? null,
          message: l.message ?? null,
          createdAt: l.createdAt.toISOString()
        }))
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, max-age=60, stale-while-revalidate=120"
        }
      }
    );
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      const dur = performance.now() - startedAt;
      console.error(`[dash:stats] requestId=${api.requestId} dur=${dur.toFixed(1)}ms error=`, err);
    }
    return api.json({ error: "Server error" }, { status: 500 });
  }
}
