import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { testimonialSchema } from "../../../lib/validation";
import { getPlanConfigForSales } from "../../../lib/planConfig";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const testimonials = await prisma.testimonial.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" },
    select: { id: true, customerName: true, rating: true, message: true, token: true, isUsed: true, isVisible: true }
  });

  return api.json(testimonials, {
    status: 200,
    headers: { "Cache-Control": "no-store, max-age=0" }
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
  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

  const salesId = session.user.role === "admin" && body.salesId ? Number(body.salesId) : session.user.salesId!;
  if (!salesId) return api.json({ error: "salesId is required" }, { status: 400 });

  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) return api.json({ error: "Sales not found" }, { status: 404 });
  const planConfig = getPlanConfigForSales(sales);
  if (planConfig.maxTestimonials !== null) {
    const testimonialCount = await prisma.testimonial.count({ where: { salesId } });
    if (testimonialCount >= planConfig.maxTestimonials) {
      return api.json(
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

  return api.json(testimonial, { status: 201 });
}
