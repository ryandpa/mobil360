import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { promoSchema } from "../../../../lib/validation";
import { getPlanConfigForSales } from "../../../../lib/planConfig";

async function ownsPromo(id: number, salesId?: number | null, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (!salesId) return false;
  const promo = await prisma.promo.findUnique({ where: { id } });
  return promo?.salesId === salesId;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const promo = await prisma.promo.findUnique({ where: { id: Number(id) } });
  if (!promo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(promo);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsPromo(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = promoSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const promo = await prisma.promo.findUnique({ where: { id: numericId } });
  if (!promo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const sales = await prisma.sales.findUnique({ where: { id: promo.salesId } });
  const planConfig = getPlanConfigForSales(sales || undefined);
  if (!planConfig.canUsePromos) {
    return NextResponse.json(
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

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsPromo(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.promo.delete({ where: { id: numericId } });
  return NextResponse.json({ success: true });
}
