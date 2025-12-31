import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { profileSchema, salesSlugSchema } from "../../../lib/validation";
import { createSalesInvite } from "../../../lib/invites";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";
import { Prisma } from "@prisma/client";
import { isReservedTenantSlug } from "../../../lib/tenant-slug";

const salesSchema = profileSchema
  .omit({ email: true })
  .extend({
    email: z.string().email(),
    slug: salesSlugSchema,
    dealership: z.string().optional().nullable(),
    csrfToken: z.string().optional().nullable()
  });

export async function GET(req: Request) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    const userId = Number(session?.user?.id);
    const role = session?.user?.role;
    const salesId = typeof (session as any)?.user?.salesId === "number" ? (session as any).user.salesId : null;

    if (!session?.user || (role !== "admin" && role !== "owner")) {
      if (process.env.DEBUG_API_SALES === "1") {
        // eslint-disable-next-line no-console
        console.log("[api] /api/sales unauthorized", { userId, salesId, message: "role not allowed" });
      }
      return api.json([], { status: 200, headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } });
    }

    const url = new URL(req.url);
    const paymentStatus = url.searchParams.get("paymentStatus");

    const where = (() => {
      if (paymentStatus === "unpaid" || paymentStatus === "paid") return { paymentStatus };
      return { paymentStatus: "paid" as const, isEnabled: true as const };
    })();

    const sales = await prisma.sales.findMany({
      where,
      orderBy: { createdAt: "desc" },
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
        paymentStatus: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return api.json(sales, {
      status: 200,
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" }
    });
  } catch (err: any) {
    if (process.env.DEBUG_API_SALES === "1") {
      const session = await getServerSession(authOptions).catch(() => null);
      const userId = Number((session as any)?.user?.id);
      const salesId = typeof (session as any)?.user?.salesId === "number" ? (session as any).user.salesId : null;
      // eslint-disable-next-line no-console
      console.log("[api] /api/sales error", { userId, salesId, message: err?.message || "unknown" });
    }
    return api.json([], { status: 200, headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } });
  }
}

export async function POST(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = salesSchema.safeParse(body);
    if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

    const { csrfToken: _csrf, ...salesData } = parsed.data;
    if (isReservedTenantSlug(salesData.slug)) {
      return api.json({ error: "Slug tidak tersedia, silakan pilih yang lain." }, { status: 400 });
    }

    const sales = await prisma.sales.create({
      data: {
        ...salesData,
        paymentStatus: "paid"
      }
    });

    await prisma.inviteToken.updateMany({
      where: { salesId: sales.id, purpose: "set-password", usedAt: null },
      data: { usedAt: new Date() }
    });

    const invite = await createSalesInvite({ salesId: sales.id, email: salesData.email });

    return api.json(
      { sales, inviteUrl: invite.inviteUrl, expiresAt: invite.expiresAt.toISOString() },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const target = (err.meta as any)?.target as string[] | undefined;
      if (Array.isArray(target) && target.includes("slug")) {
        return api.json({ error: "Slug tidak tersedia, silakan pilih yang lain." }, { status: 409 });
      }
      return api.json({ error: "Email atau slug sudah digunakan. Gunakan nilai lain." }, { status: 409 });
    }

    return api.json({ error: "Server error" }, { status: 500 });
  }
}
