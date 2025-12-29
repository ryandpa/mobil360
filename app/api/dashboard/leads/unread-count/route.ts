import { getServerSession } from "next-auth";
import { authOptions } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { createApiResponder } from "../../../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return api.json({ error: "Unauthorized" }, { status: 401 });

  const userId = Number(session.user.id);
  if (!Number.isInteger(userId) || userId <= 0) return api.json({ error: "Unauthorized" }, { status: 401 });

  const count = await prisma.notification.count({
    where: { userId, readAt: null }
  });

  return api.json(
    { count },
    {
      status: 200,
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" }
    }
  );
}

