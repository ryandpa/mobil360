import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { leadSchema } from "../../../lib/validation";
import { stripTags } from "../../../lib/sanitize";
import { checkRateLimit, getClientIp } from "../../../lib/rate-limit";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";
import { sendTelegramNotification } from "../../../lib/telegram";
import { z } from "zod";
import { LeadStatus, Prisma } from "@prisma/client";

function toLeadDto(lead: {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  carInterest: string | null;
  message: string | null;
  source: string;
  status: LeadStatus;
  createdAt: Date;
  lastContactedAt: Date | null;
}) {
  return {
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    city: lead.city,
    carInterest: lead.carInterest,
    message: lead.message,
    source: lead.source,
    status: lead.status,
    createdAt: lead.createdAt.toISOString(),
    lastContactedAt: lead.lastContactedAt ? lead.lastContactedAt.toISOString() : null
  };
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const statusParam = url.searchParams.get("status");
  const sortParam = url.searchParams.get("sort") || "newest";

  const status: LeadStatus | null =
    statusParam && Object.values(LeadStatus).includes(statusParam as LeadStatus) ? (statusParam as LeadStatus) : null;

  const orderBy = sortParam === "oldest" ? { createdAt: "asc" as const } : { createdAt: "desc" as const };

  const where: Prisma.LeadWhereInput = {};
  if (session.user.role !== "admin") where.salesId = session.user.salesId || -1;
  if (status) where.status = status;
  where.NOT = { source: { startsWith: "WA_CLICK:" } };

  const leads = await prisma.lead.findMany({
    where,
    orderBy,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      city: true,
      carInterest: true,
      message: true,
      source: true,
      status: true,
      createdAt: true,
      lastContactedAt: true
    }
  });

  return api.json(leads.map((l) => toLeadDto(l)), {
    status: 200,
    headers: { "Cache-Control": "private, max-age=120, stale-while-revalidate=300" }
  });
}

export async function POST(req: Request) {
  const api = createApiResponder(req);
  try {
    const ip = getClientIp(req);
    if (!(await checkRateLimit(`lead:${ip}`, 10, 60_000))) {
      return api.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await req.json();
    if (body?.hp) {
      return api.json({ error: "Invalid request" }, { status: 400 });
    }
    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      return api.json({ error: "Data tidak valid" }, { status: 400 });
    }

    const lead = await prisma.lead.create({
      data: {
        ...parsed.data,
        name: stripTags(parsed.data.name),
        phone: stripTags(parsed.data.phone),
        city: parsed.data.city ? stripTags(parsed.data.city) : null,
        carInterest: parsed.data.carInterest ? stripTags(parsed.data.carInterest) : null,
        message: parsed.data.message ? stripTags(parsed.data.message) : null,
        source: stripTags(parsed.data.source)
      },
      include: {
        sales: { select: { name: true, telegramChatId: true } }
      }
    });

    // Send notification to Admin via Telegram
    const salesInfo = lead.sales ? lead.sales.name : "Admin / General";
    const msg = `<b>Leads Baru Masuk!</b>\n\n` +
      `👤 <b>Nama:</b> ${lead.name}\n` +
      `📱 <b>WA:</b> ${lead.phone}\n` +
      `🚗 <b>Minat:</b> ${lead.carInterest || "-"}\n` +
      `🏙️ <b>Kota:</b> ${lead.city || "-"}\n` +
      `👨‍💼 <b>Sales:</b> ${salesInfo}\n` +
      `📝 <b>Pesan:</b> ${lead.message || "-"}\n\n` +
      `Cek dashboard leads segera.`;

    // 1. Kirim ke Admin (default env)
    await sendTelegramNotification(msg);

    // 2. Kirim ke Sales (jika punya ID & beda dengan Admin default)
    if (lead.sales && lead.sales.telegramChatId && lead.sales.telegramChatId !== process.env.TELEGRAM_CHAT_ID) {
      await sendTelegramNotification(msg, lead.sales.telegramChatId);
    }

    return api.json(
      {
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        createdAt: lead.createdAt
      },
      { status: 201 }
    );
  } catch (e) {
    return api.json({ error: "Server error" }, { status: 500 });
  }
}

const updateSchema = z.object({
  id: z.coerce.number().int(),
  status: z.nativeEnum(LeadStatus).optional(),
  setLastContactedAt: z.coerce.boolean().optional(),
  csrfToken: z.string().optional().nullable()
});

export async function PATCH(req: Request) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.salesId && session?.user?.role !== "admin") {
      return api.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

    const lead = await prisma.lead.findUnique({ where: { id: parsed.data.id } });
    if (!lead) return api.json({ error: "Not found" }, { status: 404 });

    const isAdmin = session.user.role === "admin";
    if (!isAdmin && lead.salesId !== session.user.salesId) {
      return api.json({ error: "Forbidden" }, { status: 403 });
    }

    const data: Prisma.LeadUpdateInput = {};
    if (parsed.data.status) data.status = parsed.data.status;
    if (parsed.data.setLastContactedAt) data.lastContactedAt = new Date();

    const updated = await prisma.lead.update({
      where: { id: parsed.data.id },
      data
    });

    return api.json({ ok: true, lead: toLeadDto(updated) }, { status: 200 });
  } catch {
    return api.json({ error: "Server error" }, { status: 500 });
  }
}
