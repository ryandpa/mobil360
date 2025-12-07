import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { testimonialSchema } from "../../../lib/validation";
import { getPlanConfigForSales } from "../../../lib/planConfig";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const testimonials = await prisma.testimonial.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json(testimonials);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const salesId = session.user.role === "admin" && body.salesId ? Number(body.salesId) : session.user.salesId!;
  if (!salesId) return NextResponse.json({ error: "salesId is required" }, { status: 400 });

  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) return NextResponse.json({ error: "Sales not found" }, { status: 404 });
  const planConfig = getPlanConfigForSales(sales);
  if (planConfig.maxTestimonials !== null) {
    const testimonialCount = await prisma.testimonial.count({ where: { salesId } });
    if (testimonialCount >= planConfig.maxTestimonials) {
      return NextResponse.json(
        { error: "Testimonial limit reached for your plan. Please upgrade your plan." },
        { status: 403 }
      );
    }
  }

  const testimonial = await prisma.testimonial.create({
    data: {
      ...parsed.data,
      salesId
    }
  });

  return NextResponse.json(testimonial, { status: 201 });
}
