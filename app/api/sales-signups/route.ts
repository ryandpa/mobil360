import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { toSlug } from "../../../lib/slug";
import { stripTags } from "../../../lib/sanitize";
import { checkRateLimit, getClientIp } from "../../../lib/rate-limit";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";
import { sendTelegramNotification } from "../../../lib/telegram";

const signupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^[0-9+(). -]{8,20}$/),
  whatsapp: z.string().regex(/^[0-9+(). -]{8,20}$/),
  email: z.string().email().max(150),
  city: z.string().trim().min(2).max(100),
  dealership: z.string().trim().max(140).optional().nullable(),
  plan: z.enum(["growth", "business", "enterprise"]).default("growth"),
  bio: z.string().trim().max(200).optional().nullable(),
  photoUrl: z.string().url().optional().nullable(),
  hp: z.string().optional().nullable(),
  csrfToken: z.string().optional().nullable()
});

async function generateUniqueSlug(base: string) {
  let slug = toSlug(base);
  if (!slug) slug = `sales-${Date.now()}`;
  let exists = await prisma.sales.findUnique({ where: { slug } });
  let counter = 1;
  while (exists) {
    const candidate = `${slug}-${counter}`;
    exists = await prisma.sales.findUnique({ where: { slug: candidate } });
    if (!exists) {
      slug = candidate;
      break;
    }
    counter++;
  }
  return slug;
}

export async function POST(req: Request) {
  const api = createApiResponder(req);
  try {
    const ip = getClientIp(req);
    if (!(await checkRateLimit(`signup:${ip}`, 10, 60_000))) {
      return api.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await req.json();
    if (body?.hp) {
      return api.json({ error: "Invalid request" }, { status: 400 });
    }

    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return api.json({ error: "Data tidak valid" }, { status: 400 });
    }

    const data = parsed.data;
    const slug = await generateUniqueSlug(data.name);

    const signup = await prisma.sales.create({
      data: {
        name: stripTags(data.name),
        phone: stripTags(data.phone),
        whatsapp: stripTags(data.whatsapp),
        email: data.email,
        city: stripTags(data.city),
        dealership: data.dealership ? stripTags(data.dealership) : null,
        photoUrl: data.photoUrl || null,
        bio: data.bio ? stripTags(data.bio) : null,
        slug,
        plan: data.plan,
        planExpiresAt: null,
        paymentStatus: "unpaid"
      }
    });

    // Send notification (await ensures it runs before serverless function freezes)
    await sendTelegramNotification(
      `<b>Pendaftaran Sales Baru</b>\n\n` +
      `Nama: ${signup.name}\n` +
      `Kota: ${signup.city}\n` +
      `WA: ${signup.whatsapp}\n` +
      `Plan: ${signup.plan}\n\n` +
      `Segera cek dashboard admin.`
    );

    return api.json(
      {
        id: signup.id,
        email: signup.email,
        name: signup.name,
        createdAt: signup.createdAt
      },
      { status: 201 }
    );
  } catch (e) {
    return api.json({ error: "Server error" }, { status: 500 });
  }
}
