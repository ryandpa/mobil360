import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { getEffectivePlan, getPlanConfigForSales, PLAN_CONFIGS } from "../../../../lib/planConfig";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const salesId = session.user.role === "admin" ? undefined : session.user.salesId ?? undefined;

  const [carsCount, promosCount, testimonialsCount, leads, sales] = await Promise.all([
    prisma.car.count({ where: salesId ? { salesId } : {} }),
    prisma.promo.count({ where: salesId ? { salesId } : {} }),
    prisma.testimonial.count({ where: salesId ? { salesId } : {} }),
    prisma.lead.findMany({
      where: {
        ...(salesId ? { salesId } : {}),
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
    }),
    salesId ? prisma.sales.findUnique({ where: { id: salesId } }) : null
  ]);

  const planConfig = sales ? getPlanConfigForSales(sales) : null;
  const effectivePlan = sales ? getEffectivePlan(sales) : null;
  const isExpired = sales?.planExpiresAt ? new Date(sales.planExpiresAt) < new Date() : false;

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
      plan: sales && planConfig && effectivePlan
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
}
