import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { promoSchema } from "../../../lib/validation";
import { getPlanConfigForSales } from "../../../lib/planConfig";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const promos = await prisma.promo.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, description: true, validUntil: true }
  });
  return api.json(promos, {
    status: 200,
    headers: { "Cache-Control": "private, max-age=120, stale-while-revalidate=300" }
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
  const parsed = promoSchema.safeParse(body);
  if (!parsed.success) {
    return api.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const salesId = session.user.role === "admin" && body.salesId ? Number(body.salesId) : session.user.salesId!;
  if (!salesId) return api.json({ error: "salesId is required" }, { status: 400 });

  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) return api.json({ error: "Sales not found" }, { status: 404 });
  const planConfig = getPlanConfigForSales(sales);
  if (!planConfig.canUsePromos) {
    return api.json(
      { error: "Your current plan does not include promo features. Please upgrade your plan." },
      { status: 403 }
    );
  }

  const promo = await prisma.promo.create({
    data: {
      ...parsed.data,
      validUntil: parsed.data.validUntil ? new Date(parsed.data.validUntil) : null,
      salesId
    }
  });

  return api.json(promo, { status: 201 });
}
