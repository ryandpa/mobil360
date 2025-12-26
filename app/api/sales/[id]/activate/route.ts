import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { createSalesInvite } from "../../../../../lib/invites";
import { requireCsrfFromRequest } from "../../../../../lib/csrf";
import { createApiResponder } from "../../../../../lib/observability";

const activateSchema = z.object({
  plan: z.enum(["growth", "business", "enterprise"]).default("growth"),
  planExpiresAt: z.string().optional().nullable()
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";
  if (!session?.user || !isAdmin) {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idParam } = await context.params;
  const id = Number(idParam);

  const body = await req.json();
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }
  const parsed = activateSchema.safeParse(body);
  if (!parsed.success) {
    return api.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const sales = await prisma.sales.findUnique({ where: { id } });
  if (!sales) return api.json({ error: "Sales not found" }, { status: 404 });
  if (!sales.email) return api.json({ error: "Sales email is required to activate login." }, { status: 400 });

  const planExpiresAt = parsed.data.planExpiresAt ? new Date(parsed.data.planExpiresAt) : null;

  await prisma.sales.update({
    where: { id },
    data: {
      paymentStatus: "paid",
      plan: parsed.data.plan,
      planExpiresAt
    }
  });

  await prisma.inviteToken.updateMany({
    where: { salesId: sales.id, purpose: "set-password", usedAt: null },
    data: { usedAt: new Date() }
  });

  const invite = await createSalesInvite({ salesId: sales.id, email: sales.email });

  return api.json({
    success: true,
    email: sales.email,
    inviteUrl: invite.inviteUrl,
    expiresAt: invite.expiresAt.toISOString()
  });
}
