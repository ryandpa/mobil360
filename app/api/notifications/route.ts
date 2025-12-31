import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { createApiResponder } from "../../../lib/observability";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { Prisma } from "@prisma/client";

function toUserId(session: any) {
  const userId = Number(session?.user?.id);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
}

function toNotificationDto(n: {
  id: number;
  type: "LEAD_NEW" | "WA_CLICK";
  leadId: number | null;
  waClickId?: number | null;
  createdAt: Date;
  readAt: Date | null;
  lead?: { id: number; name: string; carInterest: string | null } | null;
  waClick?: { id: number; entrypoint: string; carId: string | null } | null;
}) {
  const url = (() => {
    if (n.type === "WA_CLICK") {
      const qs = new URLSearchParams();

      const entrypoint = n.waClick?.entrypoint ?? null;
      const carIdText = n.waClick?.carId ?? null;

      if (entrypoint) qs.set("waEntrypoint", entrypoint);

      const carIdNum = carIdText ? Number(carIdText) : NaN;
      if (Number.isInteger(carIdNum) && carIdNum > 0) qs.set("waCarId", String(carIdNum));

      if (entrypoint) qs.set("hlEntry", entrypoint);
      qs.set("hlCarId", carIdText ?? "null");

      const s = qs.toString();
      return s ? `/dashboard/whatsapp-clicks?${s}` : "/dashboard/whatsapp-clicks";
    }

    return n.leadId ? `/dashboard/leads?highlight=${n.leadId}` : "/dashboard/leads";
  })();
  const title = n.type === "WA_CLICK" ? "WhatsApp click" : "Lead baru";
  const body =
    n.type === "LEAD_NEW"
      ? `${n.lead?.name ?? "Lead baru"}${n.lead?.carInterest ? ` • ${n.lead.carInterest}` : ""}`
      : "Notifikasi baru";
  const bodyText =
    n.type === "WA_CLICK"
      ? `Klik WhatsApp${n.waClick?.entrypoint ? ` (${n.waClick.entrypoint})` : ""}${n.waClick?.carId ? ` ƒ?› Car ID: ${n.waClick.carId}` : ""}`.trim()
      : body;
  const finalBodyText = (() => {
    if (n.type !== "WA_CLICK") return body;
    const entry = n.waClick?.entrypoint ? ` (${n.waClick.entrypoint})` : "";
    const car = n.waClick?.carId ? ` - Car ID: ${n.waClick.carId}` : "";
    return `Klik WhatsApp${entry}${car}`;
  })();

  return {
    id: n.id,
    type: n.type,
    leadId: n.leadId,
    waClickId: n.waClickId ?? null,
    title,
    body: finalBodyText,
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

  const waClickIds = Array.from(
    new Set(items.map((n) => (typeof (n as any).waClickId === "number" ? (n as any).waClickId : null)).filter((x): x is number => !!x))
  );

  const waClicks = await (async () => {
    if (waClickIds.length === 0) return [];
    try {
      return await prisma.$queryRaw<Array<{ id: number; entrypoint: string; carId: string | null }>>(
        Prisma.sql`SELECT id, entrypoint, car_id AS "carId" FROM whatsapp_click WHERE id IN (${Prisma.join(waClickIds)})`
      );
    } catch {
      return [];
    }
  })();

  const waById = new Map<number, { id: number; entrypoint: string; carId: string | null }>();
  for (const row of waClicks) waById.set(row.id, row);

  return api.json({
    items: items.map((n) =>
      toNotificationDto({
        ...(n as any),
        waClick: typeof (n as any).waClickId === "number" ? waById.get((n as any).waClickId) ?? null : null
      })
    )
  });
}

const patchSchema = z
  .object({
    id: z.coerce.number().int().optional(),
    all: z.coerce.boolean().optional(),
    leadId: z.coerce.number().int().optional(),
    waClickId: z.coerce.number().int().optional(),
    csrfToken: z.string().optional().nullable()
  })
  .refine((v) => Boolean(v.all) || typeof v.id === "number" || typeof v.leadId === "number" || typeof v.waClickId === "number", "target required");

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

  if (typeof parsed.data.leadId === "number") {
    const updated = await prisma.notification.updateMany({
      where: { userId, type: "LEAD_NEW", leadId: parsed.data.leadId, readAt: null },
      data: { readAt: now }
    });
    return api.json({ ok: true, updated: updated.count });
  }

  if (typeof parsed.data.waClickId === "number") {
    const updated = await prisma.notification.updateMany({
      where: { userId, type: "WA_CLICK", waClickId: parsed.data.waClickId, readAt: null },
      data: { readAt: now }
    });
    return api.json({ ok: true, updated: updated.count });
  }

  const id = parsed.data.id!;
  const updated = await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: now }
  });

  return api.json({ ok: true, updated: updated.count });
}
