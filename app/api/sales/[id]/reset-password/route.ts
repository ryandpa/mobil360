import { getServerSession } from "next-auth";
import { authOptions } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { createSalesInvite } from "../../../../../lib/invites";
import { requireCsrfFromRequest } from "../../../../../lib/csrf";
import { createApiResponder } from "../../../../../lib/observability";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";
  if (!session?.user || !isAdmin) {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const { id: idParam } = await context.params;
  const id = Number(idParam);
  if (!Number.isFinite(id)) return api.json({ error: "Invalid id" }, { status: 400 });

  const sales = await prisma.sales.findUnique({ where: { id } });
  if (!sales) return api.json({ error: "Sales not found" }, { status: 404 });
  if (!sales.email) return api.json({ error: "Sales email is required to reset password." }, { status: 400 });

  await prisma.inviteToken.updateMany({
    where: { salesId: sales.id, purpose: "reset-password", usedAt: null },
    data: { usedAt: new Date() }
  });

  const invite = await createSalesInvite({ salesId: sales.id, email: sales.email, purpose: "reset-password" });

  return api.json({
    success: true,
    email: sales.email,
    inviteUrl: invite.inviteUrl,
    expiresAt: invite.expiresAt.toISOString()
  });
}

