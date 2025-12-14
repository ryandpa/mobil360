import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { leadSchema } from "../../../lib/validation";
import { stripTags } from "../../../lib/sanitize";
import { checkRateLimit, getClientIp } from "../../../lib/rate-limit";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const leads = await prisma.lead.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" }
  });

  return api.json(leads);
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
      }
    });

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
