import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { createApiResponder } from "../../../lib/observability";
import { requireCsrfFromRequest } from "../../../lib/csrf";

function toUserId(session: any) {
  const userId = Number(session?.user?.id);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
}

function toNotificationDto(n: {
  id: number;
  type: "LEAD_NEW";
  leadId: number | null;
  createdAt: Date;
  readAt: Date | null;
  lead?: { id: number; name: string; carInterest: string | null } | null;
}) {
  const url = n.leadId ? `/dashboard/leads?highlight=${n.leadId}` : "/dashboard/leads";
  const title = n.type === "LEAD_NEW" ? "Lead baru" : "Notifikasi";
  const body =
    n.type === "LEAD_NEW"
      ? `${n.lead?.name ?? "Lead baru"}${n.lead?.carInterest ? ` • ${n.lead.carInterest}` : ""}`
      : "Notifikasi baru";

  return {
    id: n.id,
    type: n.type,
    leadId: n.leadId,
    title,
    body,
    url,
    createdAt: n.createdAt.toISOString(),
    readAt: n.readAt ? n.readAt.toISOString() : null
  };
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return api.json({ error: "Unauthorized" }, { status: 401 });
  const userId = toUserId(session);
  if (!userId) return api.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const limit = (() => {
    const raw = url.searchParams.get("limit");
    const n = raw ? Number(raw) : 20;
    return Number.isInteger(n) && n > 0 ? Math.min(n, 50) : 20;
  })();

  const items = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      lead: { select: { id: true, name: true, carInterest: true } }
    }
  });

  return api.json({ items: items.map((n) => toNotificationDto(n as any)) });
}

const patchSchema = z
  .object({
    id: z.coerce.number().int().optional(),
    all: z.coerce.boolean().optional(),
    csrfToken: z.string().optional().nullable()
  })
  .refine((v) => Boolean(v.all) || typeof v.id === "number", "id or all required");

export async function PATCH(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return api.json({ error: "Unauthorized" }, { status: 401 });
  const userId = toUserId(session);
  if (!userId) return api.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return api.json({ error: "Invalid body" }, { status: 400 });

  const now = new Date();

  if (parsed.data.all) {
    await prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now }
    });
    return api.json({ ok: true });
  }

  const id = parsed.data.id!;
  const updated = await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: now }
  });

  return api.json({ ok: true, updated: updated.count });
}

