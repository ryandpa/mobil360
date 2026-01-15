import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { profileSchema, salesSlugSchema } from "../../../../lib/validation";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { createApiResponder } from "../../../../lib/observability";
import { Prisma } from "@prisma/client";

const updateSalesSchema = profileSchema
  .partial()
  .extend({
    slug: salesSlugSchema.optional(),
    email: z.string().email().optional(),
    plan: z.enum(["growth", "business", "enterprise"]).optional(),
    planExpiresAt: z.string().optional().nullable()
  });

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(_);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  if (!Number.isInteger(id) || id <= 0) {
    return api.json({ error: "Not found" }, { status: 404 });
  }
  const sessionSalesId = session?.user?.salesId ? Number(session.user.salesId) : undefined;
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";
  if (!session?.user || (!isAdmin && sessionSalesId !== id)) {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sales = await prisma.sales.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        whatsapp: true,
        city: true,
        dealership: true,
        photoUrl: true,
        slug: true,
        bio: true,
        plan: true,
        planExpiresAt: true,
        telegramChatId: true,
        paymentStatus: true,
        createdAt: true,
        updatedAt: true
      }
    });
    if (!sales) return api.json({ error: "Not found" }, { status: 404 });
    return api.json(sales, {
      status: 200,
      headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=120" }
    });
  } catch (err: any) {
    if (process.env.DEBUG_API_SALES === "1") {
      const userId = Number((session as any)?.user?.id);
      // eslint-disable-next-line no-console
      console.log("[api] /api/sales/[id] GET error", {
        userId: Number.isInteger(userId) ? userId : null,
        salesId: sessionSalesId ?? null,
        role: session?.user?.role ?? null,
        id,
        message: err?.message || "unknown"
      });
    }
    return api.json({ error: "Not found" }, { status: 404 });
  }
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);
  const sessionSalesId = session?.user?.salesId ? Number(session.user.salesId) : undefined;
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";

  if (!session?.user || (!isAdmin && sessionSalesId !== id)) {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }
  const parsed = updateSalesSchema.safeParse(body);
  if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

  const { slug, email, plan, planExpiresAt, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  // Hanya admin/owner yang boleh ubah email/slug/plan
  if (isAdmin) {
    if (slug) data.slug = slug;
    if (email !== undefined) data.email = email;
    if (plan) data.plan = plan;
    if (planExpiresAt !== undefined) {
      data.planExpiresAt = planExpiresAt ? new Date(planExpiresAt) : null;
    }
  }

  try {
    const sales = await prisma.sales.update({
      where: { id },
      data
    });
    return api.json(sales);
  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const target = (err.meta as any)?.target as string[] | undefined;
      if (Array.isArray(target) && target.includes("slug")) {
        return api.json({ error: "Slug tidak tersedia, silakan pilih yang lain." }, { status: 409 });
      }
    }
    return api.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(_);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  if (!session?.user || session.user.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await requireCsrfFromRequest(_))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  await prisma.sales.delete({ where: { id: Number(idParam) } });
  return api.json({ success: true });
}
