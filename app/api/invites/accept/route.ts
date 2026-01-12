import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { hashInviteToken } from "../../../../lib/invites";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { createApiResponder } from "../../../../lib/observability";
import type { Prisma } from "@prisma/client";
import { sendTelegramNotification } from "../../../../lib/telegram";

const acceptSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8).max(128),
  csrfToken: z.string().optional().nullable()
});

export async function POST(req: Request) {
  const api = createApiResponder(req);
  try {
    const body = await req.json();
    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

    const tokenHash = hashInviteToken(parsed.data.token);
    const invite = await prisma.inviteToken.findUnique({ where: { tokenHash } });
    if (!invite) return api.json({ error: "Invalid invite token" }, { status: 400 });
    if (invite.usedAt) return api.json({ error: "Invite token already used" }, { status: 400 });
    if (invite.expiresAt.getTime() < Date.now()) return api.json({ error: "Invite token expired" }, { status: 400 });
    if (invite.purpose !== "set-password" && invite.purpose !== "reset-password") {
      return api.json({ error: "Invalid invite purpose" }, { status: 400 });
    }

    const sales = await prisma.sales.findUnique({ where: { id: invite.salesId } });
    if (!sales) return api.json({ error: "Sales not found" }, { status: 404 });
    if (!sales.email) return api.json({ error: "Sales email missing" }, { status: 400 });
    if (sales.email.toLowerCase() !== invite.email.toLowerCase()) {
      return api.json({ error: "Invite email mismatch" }, { status: 400 });
    }

    const hashed = await bcrypt.hash(parsed.data.password, 10);

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const existingUser = await tx.user.findUnique({ where: { email: sales.email! } });
      if (existingUser && existingUser.salesId && existingUser.salesId !== sales.id) {
        throw new Error("User email already linked to another sales");
      }

      if (existingUser) {
        await tx.user.update({
          where: { email: sales.email! },
          data: {
            password: hashed,
            role: existingUser.role || "sales",
            salesId: existingUser.salesId ?? sales.id
          }
        });
      } else {
        await tx.user.create({
          data: {
            email: sales.email!,
            password: hashed,
            role: "sales",
            salesId: sales.id
          }
        });
      }

      await tx.inviteToken.update({
        where: { tokenHash },
        data: { usedAt: new Date() }
      });
    });


    // Send Telegram Notification
    await sendTelegramNotification(
      `<b>User Baru Mengatur Password (Akun Aktif)</b>\n\n` +
      `Nama: ${sales.name}\n` +
      `Email: ${sales.email}\n` +
      `Kota: ${sales.city}\n` +
      `WA: ${sales.whatsapp || "-"}\n\n` +
      `Akun sales telah resmi aktif dan siap login.`
    );

    return api.json({ success: true });
  } catch (err: any) {
    if (typeof err?.message === "string" && err.message.includes("another sales")) {
      return api.json({ error: err.message }, { status: 400 });
    }
    return api.json({ error: "Server error" }, { status: 500 });
  }
}
