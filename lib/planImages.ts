import { getEffectivePlan } from "./planConfig";

// Tipe Sales disamakan dengan parameter pertama getEffectivePlan
type SalesForPlan = Parameters<typeof getEffectivePlan>[0];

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

export function getMaxCarImagesForSales(sales: SalesForPlan): number {
  const plan = getEffectivePlan(sales || undefined);
  return getMaxCarImagesForPlan(plan);
}
