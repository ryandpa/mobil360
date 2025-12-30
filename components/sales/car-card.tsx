"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, type ReactNode, useCallback, useRef } from "react";
import { formatCurrencyIDR } from "../../lib/utils";
import { toSlug } from "../../lib/slug";
import { CarImageSlider } from "./car-image-slider";
import { Powertrain, Transmission, VehicleCondition } from "@prisma/client";
import { isPromoActive, normalizePlanId } from "../../lib/promo";
import type { PlanId } from "../../lib/planConfig";
import PromoBadge from "../ui/promo-badge";

export type CarImageItem = { id?: number; url: string; order: number };
export type CarWithImages = {
  id: number;
  name: string;
  brand: string;
  model: string;
  year: number;
  priceOtr: number;
  promoEnabled?: boolean;
  promoLabel?: string | null;
  promoText?: string | null;
  promoPrice?: number | null;
  promoStartAt?: string | Date | null;
  promoEndAt?: string | Date | null;
  vehicleCondition?: VehicleCondition | null;
  powertrain?: Powertrain | null;
  mileageKm?: number | null;
  engineCapacityCc?: number | null;
  transmission?: Transmission | null;
  passengerCount?: number | null;
  color?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  isAvailable: boolean;
  images: CarImageItem[];
  sales?: {
    slug: string;
    city: string | null;
    plan?: string | null;
    planExpiresAt?: string | Date | null;
  } | null;
};

export interface CarCardProps {
  car: CarWithImages;
  showBrandLinks?: boolean;
  actions?: ReactNode;
  listingStateKey?: string;
  priorityImage?: boolean;
  salesPlan?: string | null;
  shimmerPromoBadge?: boolean;
}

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

function getEffectivePlanId(salesPlan: string | null | undefined, sales: CarWithImages["sales"] | null | undefined): PlanId {
  if (salesPlan) return normalizePlanId(salesPlan);

  const raw = sales?.plan;
  if (!raw) return "growth";

  const expires = toDateOrNull(sales?.planExpiresAt);
  if (expires && expires.getTime() < Date.now()) return "growth";

  return normalizePlanId(raw);
}

function CarCard({
  car,
  showBrandLinks = true,
  actions,
  listingStateKey,
  priorityImage = false,
  salesPlan,
  shimmerPromoBadge = false
}: CarCardProps) {
  const router = useRouter();
  const didPrefetchRef = useRef(false);
  const rawImages = [
    ...(car.imageUrl ? [{ url: car.imageUrl }] : []),
    ...(car.images?.map((img) => ({ url: img.url })) ?? [])
  ];
  const sliderImages = rawImages.filter(
    (img, index, self) => self.findIndex((x) => x.url === img.url) === index
  );
  const primaryImage = sliderImages.slice(0, 1);
  const carSlug = toSlug(`${car.brand} ${car.model} ${car.year} ${car.sales?.city ?? ""}`);
  const detailHref = `/car/${car.id}-${carSlug}`;

  const effectivePlanId = getEffectivePlanId(salesPlan, car.sales);
  const promoPrice = typeof car.promoPrice === "number" ? car.promoPrice : null;
  const showPromo = effectivePlanId !== "growth" && isPromoActive(car) && typeof promoPrice === "number" && promoPrice > 0;
  const promoBadgeLabel = car.promoLabel?.trim() || "PROMO";

  const prefetch = useCallback(() => {
    if (didPrefetchRef.current) return;
    didPrefetchRef.current = true;
    void router.prefetch(detailHref);
  }, [detailHref, router]);

  const handleClick = useCallback(() => {
    if (!listingStateKey) return;
    try {
      sessionStorage.setItem(`${listingStateKey}:scrollY`, String(window.scrollY));
      sessionStorage.setItem(`${listingStateKey}:restore`, "1");
    } catch {}
  }, [listingStateKey]);

  return (
    <div className="card flex h-full flex-col gap-3">
      <Link
        href={detailHref}
        prefetch={false}
        className="block space-y-2 px-1 py-1"
        onMouseEnter={prefetch}
        onTouchStart={prefetch}
        onFocus={prefetch}
        onClick={handleClick}
      >
        <div className="relative">
          <CarImageSlider
            images={primaryImage}
            alt={`${car.brand} ${car.model} ${car.year}`}
            priority={priorityImage}
            thumbWidth={720}
            sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 50vw"
          />
          {showPromo ? (
            <PromoBadge label={promoBadgeLabel} shimmer={shimmerPromoBadge} className="absolute left-3 top-3 z-10" />
          ) : null}
        </div>
        <CarTitle car={car} salesPlan={effectivePlanId} />
      </Link>
      <CarInfo car={car} showBrandLinks={showBrandLinks} salesPlan={effectivePlanId} />
      {actions && <div className="mt-auto px-3 pb-3 sm:px-4 sm:pb-4">{actions}</div>}
    </div>
  );
}

export default memo(CarCard);

function CarInfo({ car, showBrandLinks, salesPlan }: { car: CarWithImages; showBrandLinks: boolean; salesPlan?: string | null }) {
  const planId = normalizePlanId(salesPlan);
  const promoActive = planId !== "growth" && isPromoActive(car);
  const promoPrice = typeof car.promoPrice === "number" ? car.promoPrice : null;
  const showPromoPrice = promoActive && typeof promoPrice === "number" && promoPrice > 0;

  const chips = (() => {
    const list: string[] = [];
    if (car.vehicleCondition) list.push(car.vehicleCondition === VehicleCondition.BARU ? "Baru" : "Bekas");
    if (car.powertrain) list.push(car.powertrain === Powertrain.LISTRIK ? "Listrik" : "Bensin");
    if (car.transmission) list.push(car.transmission === "MANUAL" ? "Manual" : "Automatic");
    if (car.color) list.push(car.color);
    if (typeof car.passengerCount === "number" && car.passengerCount > 0) list.push(`${car.passengerCount} seat`);
    return list.slice(0, 4);
  })();

  return (
    <div className="flex-1 space-y-1 px-3 pt-1 pb-2 sm:px-4 sm:py-3">
      <p className="hidden text-xs uppercase tracking-wide text-slate-500 sm:block">{car.brand} | {car.model} | {car.year}</p>
      {showPromoPrice ? (
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-slate-500 line-through">{formatCurrencyIDR(car.priceOtr)}</p>
          <p className="text-sm font-semibold text-red-600 sm:text-base">{formatCurrencyIDR(promoPrice!)}</p>
        </div>
      ) : (
        <p className="text-sm font-semibold text-slate-700 sm:text-base">{formatCurrencyIDR(car.priceOtr)}</p>
      )}
      {chips.length ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {chips.map((c) => (
            <span key={c} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 sm:text-[11px]">
              {c}
            </span>
          ))}
        </div>
      ) : null}
      <p className="text-[11px] text-slate-600 sm:text-xs">Transmisi: {car.transmission ? (car.transmission === "MANUAL" ? "Manual" : "Automatic") : "-"}</p>
      <p className="text-[11px] text-slate-600 sm:text-xs">Warna: {car.color || "-"}</p>
      {car.description && <p className="text-sm text-slate-700 line-clamp-2">{car.description}</p>}
      <p className="text-[11px] text-emerald-700 sm:text-xs">{car.isAvailable ? "Tersedia" : "Tidak tersedia"}</p>
      {showBrandLinks && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          {car.brand && (
            <Link href={`/brand/${toSlug(car.brand)}`} className="hover:underline" prefetch={false}>
              Lihat mobil {car.brand} lainnya
            </Link>
          )}
          {car.brand && car.sales?.city && <span className="text-slate-400">•</span>}
          {car.sales?.city && (
            <Link href={`/area/${toSlug(car.sales.city)}`} className="hover:underline" prefetch={false}>
              Lihat mobil di {car.sales.city}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function CarTitle({ car, salesPlan }: { car: CarWithImages; salesPlan?: string | null }) {
  const planId = normalizePlanId(salesPlan);
  const promoActive = planId !== "growth" && isPromoActive(car);
  const promoPrice = typeof car.promoPrice === "number" ? car.promoPrice : null;
  const showPromo = promoActive && typeof promoPrice === "number" && promoPrice > 0;

  return (
    <div className="space-y-0.5 px-3 pt-2 pb-1.5 sm:px-4 sm:py-3">
      <p className="line-clamp-2 text-[13px] font-semibold text-slate-900 sm:text-lg">
        {car.year} {car.brand} {car.name} {car.model}
      </p>
      {showPromo && car.promoText ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-600 line-clamp-1">{car.promoText}</span>
        </div>
      ) : null}
      <p className="line-clamp-2 text-xs text-slate-600 sm:text-sm">{car.name}</p>
    </div>
  );
}
