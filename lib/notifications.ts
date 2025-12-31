import { prisma } from "./prisma";
import { sendWebPush, type WebPushSubscription } from "./web-push";

export async function createLeadNotification(params: {
  salesId: number;
  leadId: number;
}) {
  const user = await prisma.user.findUnique({
    where: { salesId: params.salesId },
    select: { id: true }
  });
  if (!user) return null;

  const notif = await prisma.notification.create({
    data: {
      userId: user.id,
      type: "LEAD_NEW",
      leadId: params.leadId
    },
    select: { id: true, createdAt: true }
  });

  return notif;
}

export async function createWaClickNotification(params: { salesId: number; waClickId: string }) {
  const user = await prisma.user.findUnique({
    where: { salesId: params.salesId },
    select: { id: true }
  });
  if (!user) return null;

  const existingUnread = await prisma.notification.findFirst({
    where: { userId: user.id, type: "WA_CLICK", waClickId: params.waClickId, readAt: null },
    select: { id: true, createdAt: true }
  });
  if (existingUnread) return existingUnread;

  return prisma.notification.create({
    data: {
      userId: user.id,
      type: "WA_CLICK",
      waClickId: params.waClickId
    },
    select: { id: true, createdAt: true }
  });
}

export async function sendLeadWebPush(params: { userId: number; leadId: number }) {
  const subs = await prisma.pushSubscription.findMany({
    where: { userId: params.userId },
    select: { endpoint: true, p256dh: true, auth: true }
  });
  if (subs.length === 0) return;

  const lead = await prisma.lead.findUnique({
    where: { id: params.leadId },
    select: { id: true, name: true, carInterest: true, createdAt: true }
  });
  if (!lead) return;

  const title = "Lead baru";
  const body = lead.carInterest ? `${lead.name} • ${lead.carInterest}` : lead.name;
  const url = `/dashboard/leads?highlight=${lead.id}`;

  for (const s of subs) {
    const sub: WebPushSubscription = {
      endpoint: s.endpoint,
      keys: { p256dh: s.p256dh, auth: s.auth }
    };

    try {
      const res = await sendWebPush(sub, { title, body, url });
      if (!res.ok && (res.status === 404 || res.status === 410)) {
        await prisma.pushSubscription.deleteMany({ where: { userId: params.userId, endpoint: s.endpoint } });
      }
    } catch {
      // ignore send errors
    }
  }
}
