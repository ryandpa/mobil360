import { getServerSession } from "next-auth";
import { authOptions } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { createApiResponder } from "../../../../../lib/observability";
import { requireCsrfFromRequest } from "../../../../../lib/csrf";

export async function POST(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return api.json({ error: "Unauthorized" }, { status: 401 });

  const userId = Number(session.user.id);
  if (!Number.isInteger(userId) || userId <= 0) return api.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() }
  });

  return api.json({ ok: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
}

