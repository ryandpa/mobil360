import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "../../../../lib/rate-limit";
import { stripTags } from "../../../../lib/sanitize";
import { createWaClickNotification } from "../../../../lib/notifications";

const bodySchema = z.object({
  salesId: z.string().trim().min(1).max(64),
  carId: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((v) => {
      if (v == null) return null;
      const s = String(v).trim();
      if (!s) return null;
      return s;
    }),
  entrypoint: z.string().min(1).max(64),
  pagePath: z.string().max(512).nullable().optional(),
  waUrl: z.string().max(1024).nullable().optional()
});

function toIntOrNull(input: string | null | undefined) {
  if (!input) return null;
  const n = Number(input);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function buildWaLeadSource(entrypoint: string) {
  const raw = `WA_CLICK:${entrypoint}`;
  return raw.length > 50 ? raw.slice(0, 50) : raw;
}

function getOrCreateSessionId(existing: string | undefined | null) {
  if (existing && existing.length >= 8) return existing;
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getOrSetSessionId(req: Request) {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader.match(/(?:^|;\s*)mh_sid=([^;]+)/);
  const sessionId = getOrCreateSessionId(match?.[1] ? decodeURIComponent(match[1]) : null);
  return { sessionId, shouldSetCookie: !match?.[1] };
}

export async function POST(req: Request) {
  const api = createApiResponder(req);

  try {
    const body = await req.json().catch(() => null);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return api.json({ error: "Invalid body" }, { status: 400 });

    const { sessionId, shouldSetCookie } = getOrSetSessionId(req);

    const salesIdNum = toIntOrNull(parsed.data.salesId);
    if (!salesIdNum) return api.json({ error: "Invalid salesId" }, { status: 400 });

    const normalizedCarId = parsed.data.carId ?? null;

    const referrer = req.headers.get("referer") ?? null;
    const userAgent = req.headers.get("user-agent") ?? null;
    const pagePath = parsed.data.pagePath ?? null;

    const row = await prisma.$queryRaw<
      Array<{
        id: number;
        click_count: number;
        first_clicked_at: Date;
        last_clicked_at: Date;
      }>
    >(
      Prisma.sql`
        INSERT INTO whatsapp_click (
          sales_id,
          car_id,
          entrypoint,
          page_path,
          referrer,
          user_agent,
          session_id,
          click_count,
          first_clicked_at,
          last_clicked_at
        ) VALUES (
          CAST(${parsed.data.salesId} AS text),
          ${normalizedCarId === null ? Prisma.sql`NULL` : Prisma.sql`CAST(${normalizedCarId} AS text)`},
          ${parsed.data.entrypoint},
          ${pagePath},
          ${referrer},
          ${userAgent},
          CAST(${sessionId} AS text),
          1,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (sales_id, car_id, entrypoint, session_id)
        DO UPDATE SET
          click_count = whatsapp_click.click_count + 1,
          last_clicked_at = CURRENT_TIMESTAMP
        RETURNING id, click_count, first_clicked_at, last_clicked_at
      `
    );

    const first = row[0];
    if (!first) return api.json({ error: "Server error" }, { status: 500 });

    if (first.click_count === 1) {
      void createWaClickNotification({ salesId: salesIdNum, waClickId: first.id }).catch(() => null);
    }

    const ip = getClientIp(req);
    const dedupKey = `wa-lead:${ip}:${salesIdNum}:${normalizedCarId ?? "null"}`;
    const canCreateLead = await checkRateLimit(dedupKey, 1, 10_000);

    let leadId: number | null = null;
    if (canCreateLead) {
      const messageParts = [
        `WA click (${stripTags(parsed.data.entrypoint)})`,
        pagePath ? `page: ${stripTags(pagePath)}` : null,
        referrer ? `ref: ${stripTags(referrer)}` : null
      ].filter(Boolean);

      const lead = await prisma.lead.create({
        data: {
          salesId: salesIdNum,
          name: "WhatsApp Click",
          phone: "00000000",
          email: null,
          city: null,
          carInterest: normalizedCarId ? `Car ID: ${String(normalizedCarId).slice(0, 64)}` : null,
          message: messageParts.join(" | ").slice(0, 800),
          source: buildWaLeadSource(parsed.data.entrypoint),
          status: "NEW"
        },
        select: { id: true }
      });
      leadId = lead.id;
    }

    const res = api.json(
      {
        ok: true,
        id: first.id,
        clickCount: first.click_count,
        firstClickedAt: first.first_clicked_at.toISOString(),
        lastClickedAt: first.last_clicked_at.toISOString(),
        sessionId,
        leadId
      },
      { status: 200 }
    ) as NextResponse;

    if (shouldSetCookie) {
      res.cookies.set("mh_sid", sessionId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7
      });
    }
    return res;
  } catch {
    return api.json({ error: "Server error" }, { status: 500 });
  }
}
