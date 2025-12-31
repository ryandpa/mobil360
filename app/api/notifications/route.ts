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
  waClickId?: string | null;
  createdAt: Date;
  readAt: Date | null;
  lead?: { id: number; name: string; carInterest: string | null } | null;
  waClick?: { id: string; entrypoint: string; carId: string | null } | null;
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
  try {
    const session = await getServerSession(authOptions);
    const userId = toUserId(session);
    if (!userId) return api.json({ ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 200 });

    const url = new URL(req.url);
    const limit = (() => {
      const raw = url.searchParams.get("limit");
      const n = raw ? Number(raw) : 20;
      return Number.isInteger(n) && n > 0 ? Math.min(n, 20) : 20;
    })();

    const [rows, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, type: true, leadId: true, waClickId: true, createdAt: true, readAt: true }
      }),
      prisma.notification.count({ where: { userId, readAt: null } })
    ]);

    const leadIds = Array.from(new Set(rows.map((n) => n.leadId).filter((x): x is number => typeof x === "number")));
    const waClickIds = Array.from(new Set(rows.map((n) => n.waClickId).filter((x): x is string => typeof x === "string" && x.length > 0)));

    const [leads, waClicks] = await Promise.all([
      leadIds.length > 0
        ? prisma.lead.findMany({ where: { id: { in: leadIds } }, select: { id: true, name: true, carInterest: true } })
        : Promise.resolve([]),
      waClickIds.length > 0
        ? (async () => {
            try {
              return await prisma.$queryRaw<Array<{ id: string; entrypoint: string; carId: string | null }>>(
                Prisma.sql`SELECT id::text AS id, entrypoint, car_id AS "carId" FROM whatsapp_click WHERE id IN (${Prisma.join(waClickIds)})`
              );
            } catch {
              return [];
            }
          })()
        : Promise.resolve([])
    ]);

    const leadById = new Map<number, { id: number; name: string; carInterest: string | null }>();
    for (const l of leads) leadById.set(l.id, l);

    const waById = new Map<string, { id: string; entrypoint: string; carId: string | null }>();
    for (const row of waClicks) waById.set(row.id, row);

    const items = rows.map((n) =>
      toNotificationDto({
        ...(n as any),
        lead: typeof n.leadId === "number" ? leadById.get(n.leadId) ?? null : null,
        waClick: typeof n.waClickId === "string" ? waById.get(n.waClickId) ?? null : null
      })
    );

    return api.json({ ok: true, data: { unreadCount, items } }, { status: 200 });
  } catch (err: any) {
    if (process.env.DEBUG_NOTIF === "1") {
      // eslint-disable-next-line no-console
      console.error("[notif] list error", { error: err });
    }
    return api.json({ ok: false, error: { code: "INTERNAL", message: "Failed to load notifications" } }, { status: 200 });
  }
}

const patchSchema = z
  .object({
    id: z.coerce.number().int().optional(),
    all: z.coerce.boolean().optional(),
    leadId: z.coerce.number().int().optional(),
    waClickId: z.string().trim().min(1).max(128).optional(),
    csrfToken: z.string().optional().nullable()
  })
  .refine((v) => Boolean(v.all) || typeof v.id === "number" || typeof v.leadId === "number" || typeof v.waClickId === "string", "target required");

export async function PATCH(req: Request) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    const userId = toUserId(session);
    if (!userId) return api.json({ ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 200 });

    const body = await req.json().catch(() => null);
    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ ok: false, error: { code: "CSRF", message: "Invalid CSRF token" } }, { status: 200 });
    }

    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return api.json({ ok: false, error: { code: "BAD_REQUEST", message: "Invalid body" } }, { status: 200 });

    const now = new Date();

    if (parsed.data.all) {
      const updated = await prisma.notification.updateMany({
        where: { userId, readAt: null },
        data: { readAt: now }
      });
      return api.json({ ok: true, updated: updated.count }, { status: 200 });
    }

    if (typeof parsed.data.leadId === "number") {
      const updated = await prisma.notification.updateMany({
        where: { userId, type: "LEAD_NEW", leadId: parsed.data.leadId, readAt: null },
        data: { readAt: now }
      });
      return api.json({ ok: true, updated: updated.count }, { status: 200 });
    }

    if (typeof parsed.data.waClickId === "string") {
      const updated = await prisma.notification.updateMany({
        where: { userId, type: "WA_CLICK", waClickId: parsed.data.waClickId, readAt: null },
        data: { readAt: now }
      });
      return api.json({ ok: true, updated: updated.count }, { status: 200 });
    }

    const id = parsed.data.id!;
    const updated = await prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: now }
    });

    return api.json({ ok: true, updated: updated.count }, { status: 200 });
  } catch (err: any) {
    if (process.env.DEBUG_NOTIF === "1") {
      // eslint-disable-next-line no-console
      console.error("[notif] patch error", { error: err });
    }
    return api.json({ ok: false, error: { code: "INTERNAL", message: "Failed to update notifications" } }, { status: 200 });
  }
}
