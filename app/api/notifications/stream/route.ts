import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

  const userId = Number(session.user.id);
  if (!Number.isInteger(userId) || userId <= 0) return new Response("Unauthorized", { status: 401 });

  const encoder = new TextEncoder();
  let interval: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      const ping = () => controller.enqueue(encoder.encode(`: ping\n\n`));

      let lastUnread = -1;
      let lastNotifId: number | null = null;

      const tick = async () => {
        if (closed) return;
        try {
          const [unreadCount, latest] = await Promise.all([
            prisma.notification.count({ where: { userId, readAt: null } }),
            prisma.notification.findFirst({
              where: { userId },
              orderBy: { createdAt: "desc" },
              select: { id: true, type: true, leadId: true, waClickId: true, createdAt: true }
            })
          ]);

          const latestId = latest?.id ?? null;
          if (unreadCount !== lastUnread || latestId !== lastNotifId) {
            lastUnread = unreadCount;
            lastNotifId = latestId;
            send({
              unreadCount,
              lastNotification: latest
                ? { id: latest.id, type: latest.type, leadId: latest.leadId, waClickId: (latest as any).waClickId ?? null, createdAt: latest.createdAt.toISOString() }
                : null
            });
          } else {
            ping();
          }
        } catch {
          ping();
        }
      };

      void tick();
      interval = setInterval(() => {
        void tick();
      }, 3000);

      controller.enqueue(encoder.encode("retry: 5000\n\n"));
    },
    cancel() {
      closed = true;
      if (interval) clearInterval(interval);
      interval = null;
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    }
  });
}
