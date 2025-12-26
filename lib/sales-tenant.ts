import { cache } from "react";
import { prisma } from "./prisma";

export const getSalesTenantPlan = cache(async (slug: string) => {
  const v = slug.trim().toLowerCase();
  if (!v) return null;
  return prisma.sales.findFirst({
    where: { slug: v, paymentStatus: "paid" },
    select: { id: true, slug: true, plan: true }
  });
});
