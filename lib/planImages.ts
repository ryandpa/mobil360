import { Sales } from "@prisma/client";
import { getEffectivePlan } from "./planConfig";

// Max images per car by plan (additive; does not change existing plan logic)
export function getMaxCarImagesForPlan(plan: string | null | undefined): number {
  switch (plan) {
    case "enterprise":
      return 20;
    case "business":
      return 10;
    case "growth":
    default:
      return 6;
  }
}

export function getMaxCarImagesForSales(sales: Sales | null | undefined): number {
  const plan = getEffectivePlan(sales || undefined);
  return getMaxCarImagesForPlan(plan);
}
