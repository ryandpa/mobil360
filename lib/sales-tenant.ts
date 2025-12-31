import { cache } from "react";
import { prisma } from "./prisma";

export const getSalesTenantPlan = cache(async (slug: string) => {
  const v = slug.trim().toLowerCase();
  if (!v) return null;
  return prisma.sales.findFirst({
    where: { slug: v, paymentStatus: "paid", isEnabled: true },
    select: { id: true, slug: true, plan: true }
  });
});

export const getSalesTenantSeo = cache(async (slug: string) => {
  const v = slug.trim().toLowerCase();
  if (!v) return null;
  return prisma.sales.findFirst({
    where: { slug: v, paymentStatus: "paid", isEnabled: true },
    select: {
      id: true,
      slug: true,
      name: true,
      city: true,
      dealership: true,
      photoUrl: true,
      whatsapp: true,
      phone: true,
      plan: true
    }
  });
});
