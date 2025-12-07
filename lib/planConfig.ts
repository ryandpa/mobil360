// local Sales type matching schema.prisma
type Sales = {
  id: number;
  name: string;
  phone: string;
  whatsapp: string;
  email: string | null;
  city: string;
  dealership: string | null;
  photoUrl: string | null;
  slug: string;
  bio: string | null;
  createdAt: Date;
  updatedAt: Date;
  plan: string;
  planExpiresAt: Date | null;
  paymentStatus: string;
};

export type PlanId = "growth" | "business" | "enterprise";

export interface PlanConfig {
  id: PlanId;
  label: string;
  description: string;
  maxCars: number;
  maxPhotosPerCar: number;
  maxTestimonials: number | null; // null = unlimited
  canUsePromos: boolean;
  canUseCustomSubdomain: boolean;
}

export const PLAN_CONFIGS: Record<PlanId, PlanConfig> = {
  growth: {
    id: "growth",
    label: "Growth",
    description: "Untuk sales individu yang mulai membangun kehadiran.",
    maxCars: 10,
    maxPhotosPerCar: 6,
    maxTestimonials: 3,
    canUsePromos: false,
    canUseCustomSubdomain: false
  },
  business: {
    id: "business",
    label: "Business",
    description: "Untuk sales aktif yang butuh lebih banyak kapasitas.",
    maxCars: 50,
    maxPhotosPerCar: 10,
    maxTestimonials: null,
    canUsePromos: true,
    canUseCustomSubdomain: true
  },
  enterprise: {
    id: "enterprise",
    label: "Enterprise",
    description: "Untuk dealer/showroom dengan banyak listing.",
    maxCars: 300,
    maxPhotosPerCar: 20,
    maxTestimonials: null,
    canUsePromos: true,
    canUseCustomSubdomain: true
  }
};

export function getEffectivePlan(sales: Sales | null | undefined): PlanId {
  if (!sales) return "growth";
  const now = new Date();
  const expires = sales.planExpiresAt ? new Date(sales.planExpiresAt) : null;
  const basePlan = (sales.plan as PlanId) || "growth";
  const validPlan: PlanId = ["growth", "business", "enterprise"].includes(basePlan) ? basePlan : "growth";

  if (expires && expires.getTime() < now.getTime()) {
    return "growth";
  }
  return validPlan;
}

export function getPlanConfigForSales(sales: Sales | null | undefined): PlanConfig {
  const planId = getEffectivePlan(sales);
  return PLAN_CONFIGS[planId];
}
