import type { PlanId } from "./planConfig";

export type PromoLike = {
  promoEnabled?: boolean | null;
  promoPrice?: number | null;
  promoStartAt?: Date | string | null;
  promoEndAt?: Date | string | null;
};

function toDateOrNull(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const d = new Date(trimmed);
    return Number.isFinite(d.getTime()) ? d : null;
  }
  return null;
}

export function isPromoActive(input: PromoLike, now: Date = new Date()): boolean {
  if (!input?.promoEnabled) return false;
  // Previously: if (typeof input.promoPrice !== "number" || !(input.promoPrice > 0)) return false;
  // Now: allow 0 or null price, as long as enabled.

  const start = toDateOrNull(input.promoStartAt);
  const end = toDateOrNull(input.promoEndAt);

  const nowMs = now.getTime();
  if (!Number.isFinite(nowMs)) return false;

  if (start && start.getTime() > nowMs) return false;
  if (end && end.getTime() <= nowMs) return false;
  return true;
}

export function normalizePlanId(plan: string | null | undefined): PlanId {
  if (plan === "business" || plan === "enterprise") return plan;
  return "growth";
}
