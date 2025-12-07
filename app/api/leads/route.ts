import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { leadSchema } from "../../../lib/validation";
import { stripTags } from "../../../lib/sanitize";
import { checkRateLimit, getClientIp } from "../../../lib/rate-limit";
import { verifyCsrfToken } from "../../../lib/csrf";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const leads = await prisma.lead.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json(leads);
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`lead:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await req.json();
    if (body?.hp) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (!(await verifyCsrfToken(body?.csrfToken))) {
      return NextResponse.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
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

    return NextResponse.json(
      {
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        createdAt: lead.createdAt
      },
      { status: 201 }
    );
  } catch (e) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
