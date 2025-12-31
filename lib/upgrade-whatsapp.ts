export const UPGRADE_WA_PHONE = "6287881965858";

export type EffectivePlanId = "growth" | "business" | "enterprise";
export type UpgradeTargetPlan = "Business" | "Enterprise";

export function normalizeEffectivePlanId(plan: unknown): EffectivePlanId | null {
  if (plan === "growth" || plan === "business" || plan === "enterprise") return plan;
  return null;
}

export function getUpgradeTargetPlan(effectivePlan: unknown): UpgradeTargetPlan | null {
  const planId = normalizeEffectivePlanId(effectivePlan);
  if (!planId) return null;
  if (planId === "growth") return "Business";
  if (planId === "business") return "Enterprise";
  return null;
}

export function getUpgradeCtaLabel(effectivePlan: unknown): string | null {
  const target = getUpgradeTargetPlan(effectivePlan);
  if (!target) return null;
  if (target === "Business") return "Upgrade ke Business";
  return "Upgrade ke Enterprise";
}

export function buildUpgradeWhatsAppUrl({
  effectivePlan,
  salesName,
  salesSlug
}: {
  effectivePlan: unknown;
  salesName: string | null | undefined;
  salesSlug: string | null | undefined;
}) {
  const target = getUpgradeTargetPlan(effectivePlan);
  if (!target) return null;

  const safeName = (salesName ?? "").trim() || "-";
  const safeSlug = (salesSlug ?? "").trim() || "-";
  const text = `Halo MobilHub, saya ingin upgrade paket ke ${target}. Akun: ${safeName} (${safeSlug}). Terima kasih.`;
  return `https://wa.me/${UPGRADE_WA_PHONE}?text=${encodeURIComponent(text)}`;
}

