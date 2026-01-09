import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { testimonialSchema } from "../../../../lib/validation";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { createApiResponder } from "../../../../lib/observability";

async function ownsTestimonial(id: number, salesId?: number | null, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (!salesId) return false;
  const testimonial = await prisma.testimonial.findUnique({ where: { id } });
  return testimonial?.salesId === salesId;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return api.json({ error: "Invalid id" }, { status: 400 });
  }

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });
  const isAdmin = session.user.role === "admin" || session.user.role === "owner";
  const salesId = session.user.salesId ?? null;
  if (!isAdmin && !salesId) return api.json({ error: "Forbidden" }, { status: 403 });

  const testimonial = await prisma.testimonial.findFirst({
    where: isAdmin ? { id: numericId } : { id: numericId, salesId: salesId as number }
  });
  if (!testimonial) return api.json({ error: "Not found" }, { status: 404 });
  return api.json(testimonial, {
    status: 200,
    headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" }
  });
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
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return api.json({ error: "Invalid id" }, { status: 400 });
  }

  const allowed = await ownsTestimonial(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return api.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }
  // Extended schema for updates (allow toggling visibility, partial updates)
  const updateSchema = testimonialSchema.extend({
    isVisible: z.boolean().optional()
  }).partial();

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

  const testimonial = await prisma.testimonial.update({
    where: { id: numericId },
    data: parsed.data,
    include: { sales: { select: { slug: true } } }
  });

  // Revalidate the sales profile page
  if (testimonial.sales?.slug) {
    // revalidateTag(`sales-${testimonial.salesId}-testimonials`);
    revalidatePath(`/sales/${testimonial.sales.slug}`);
    revalidatePath(`/${testimonial.sales.slug}`);
  }

  return api.json(testimonial);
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
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return api.json({ error: "Invalid id" }, { status: 400 });
  }

  const allowed = await ownsTestimonial(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return api.json({ error: "Forbidden" }, { status: 403 });

  const testimonial = await prisma.testimonial.delete({
    where: { id: numericId },
    include: { sales: { select: { slug: true } } }
  });

  // Revalidate the sales profile page
  if (testimonial.sales?.slug) {
    // revalidateTag(`sales-${testimonial.salesId}-testimonials`);
    revalidatePath(`/sales/${testimonial.sales.slug}`);
    revalidatePath(`/${testimonial.sales.slug}`);
  }
  return api.json({ success: true });
}
