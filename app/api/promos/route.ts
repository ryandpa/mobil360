import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { promoSchema } from "../../../lib/validation";
import { getPlanConfigForSales } from "../../../lib/planConfig";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const promos = await prisma.promo.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(promos);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = promoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const salesId = session.user.role === "admin" && body.salesId ? Number(body.salesId) : session.user.salesId!;
  if (!salesId) return NextResponse.json({ error: "salesId is required" }, { status: 400 });

  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) return NextResponse.json({ error: "Sales not found" }, { status: 404 });
  const planConfig = getPlanConfigForSales(sales);
  if (!planConfig.canUsePromos) {
    return NextResponse.json(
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

  return NextResponse.json(promo, { status: 201 });
}
