import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { promoSchema } from "../../../../lib/validation";
import { getPlanConfigForSales } from "../../../../lib/planConfig";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { createApiResponder } from "../../../../lib/observability";

async function ownsPromo(id: number, salesId?: number | null, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (!salesId) return false;
  const promo = await prisma.promo.findUnique({ where: { id } });
  return promo?.salesId === salesId;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const api = createApiResponder(req);
  const { id } = await context.params;

  const promo = await prisma.promo.findUnique({ where: { id: Number(id) } });
  if (!promo) return api.json({ error: "Not found" }, { status: 404 });
  return api.json(promo);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsPromo(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return api.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }
  const parsed = promoSchema.safeParse(body);
  if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

  const promo = await prisma.promo.findUnique({ where: { id: numericId } });
  if (!promo) return api.json({ error: "Not found" }, { status: 404 });
  const sales = await prisma.sales.findUnique({ where: { id: promo.salesId } });
  const planConfig = getPlanConfigForSales(sales || undefined);
  if (!planConfig.canUsePromos) {
    return api.json(
      { error: "Your current plan does not include promo features. Please upgrade your plan." },
      { status: 403 }
    );
  }

  const updated = await prisma.promo.update({
    where: { id: numericId },
    data: {
      ...parsed.data,
      validUntil: parsed.data.validUntil ? new Date(parsed.data.validUntil) : null
    }
  });

  return api.json(updated);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await requireCsrfFromRequest(req))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const allowed = await ownsPromo(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return api.json({ error: "Forbidden" }, { status: 403 });

  await prisma.promo.delete({ where: { id: numericId } });
  return api.json({ success: true });
}
