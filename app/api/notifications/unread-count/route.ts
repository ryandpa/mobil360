import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    const userId = Number(session?.user?.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return api.json({ ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 200 });
    }

    const unreadCount = await prisma.notification.count({
      where: { userId, readAt: null }
    });

    return api.json({ ok: true, data: { unreadCount } }, { status: 200 });
  } catch (err: any) {
    if (process.env.DEBUG_NOTIF === "1") {
      // eslint-disable-next-line no-console
      console.error("[notif] unread-count error", { error: err });
    }
    return api.json({ ok: false, error: { code: "INTERNAL", message: "Failed to load unread count" } }, { status: 200 });
  }
}
