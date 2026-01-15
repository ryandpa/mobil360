import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { Prisma } from "@prisma/client";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return api.json(
        { ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
        { status: 200, headers: { "Cache-Control": "private, no-store" } }
      );
    }
    if (session.user.role !== "admin") {
      return api.json(
        { ok: false, error: { code: "FORBIDDEN", message: "Forbidden" } },
        { status: 200, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const rows = await prisma.sales.findMany({
      orderBy: { id: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        city: true,
        slug: true,
        paymentStatus: true,
        isEnabled: true,
        telegramChatId: true,
        createdAt: true
      }
    });

    return api.json(
      { ok: true, data: { items: rows } },
      { status: 200, headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=60" } }
    );
  } catch (err: any) {
    let message = "Internal error";
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2022") {
      message = "Missing Sales.isEnabled";
    }

    if (process.env.DEBUG_ADMIN_SALES === "1") {
      // eslint-disable-next-line no-console
      console.error("[admin-sales-enabled]", { message: err?.message || message, stack: err?.stack });
    }

    return api.json({ ok: false, error: { code: "INTERNAL", message } }, { status: 200, headers: { "Cache-Control": "private, no-store" } });
  }
}

const patchSchema = z.object({
  id: z.coerce.number().int(),
  isEnabled: z.coerce.boolean(),
  csrfToken: z.string().optional().nullable()
});

export async function PATCH(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") return api.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return api.json({ error: "Invalid body" }, { status: 400 });

  const updated = await prisma.sales.update({
    where: { id: parsed.data.id },
    data: { isEnabled: parsed.data.isEnabled }
  });

  return api.json({ ok: true, sales: updated }, { status: 200, headers: { "Cache-Control": "no-store" } });
}
