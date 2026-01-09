"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CarCard, { type CarWithImages } from "../sales/car-card";
import LeadForm from "../forms/lead-form";
import { SkeletonListingGrid } from "../ui/skeletons";
import { Powertrain, VehicleCondition } from "@prisma/client";
import { parsePowertrain, parseVehicleCondition } from "../../lib/car-enums";
import WhatsAppTrackedLink from "./whatsapp-tracked-link";
import { normalizePhoneToWaDigits } from "../../lib/phone";

type SalesSummary = {
  id: number;
  name: string;
  city: string | null;
  dealership: string | null;
  bio: string | null;
  photoUrl: string | null;
  whatsapp: string | null;
  phone: string | null;
  plan: string;
  promosCount: number;
  testimonialsCount: number;
  carsCount?: number | null;
  promoCarsCount?: number | null;
};

type SortKey = "newest" | "price_low" | "price_high" | "year_new" | "year_old";
type ConditionFilter = "all" | VehicleCondition;
type PowertrainFilter = "all" | Powertrain;

function normalizeTransmissionParam(value: string | null) {
  if (!value) return null;
  const v = value.trim();
  const lower = v.toLowerCase();
  if (lower === "automatic") return "AUTOMATIC";
  if (lower === "manual") return "MANUAL";
  if (lower === "cvt") return "AUTOMATIC";
  if (lower === "dct") return "AUTOMATIC";
  if (v === "AUTOMATIC" || v === "MANUAL") return v;
  return v;
}

function transmissionLabel(value: string) {
  if (value === "AUTOMATIC") return "Automatic";
  if (value === "MANUAL") return "Manual";
  return value;
}

function carInterestLabel(car: CarWithImages) {
  return `${car.brand} ${car.model} ${car.year}`;
}

type Filters = {
  brand: string;
  transmission: string;
  sort: SortKey;
  condition: ConditionFilter;
  powertrain: PowertrainFilter;
};

function applyFilters(cars: CarWithImages[], filters: Filters, exclude?: keyof Filters) {
  return cars.filter((car) => {
    if (exclude !== "condition" && filters.condition !== "all") {
      if (car.vehicleCondition !== filters.condition) return false;
    }
    if (exclude !== "powertrain" && filters.powertrain !== "all") {
      if (car.powertrain !== filters.powertrain) return false;
    }
    if (exclude !== "brand" && filters.brand !== "all") {
      if (car.brand !== filters.brand) return false;
    }
    if (exclude !== "transmission" && filters.transmission !== "all") {
      if (car.transmission !== filters.transmission) return false;
    }
    return true;
  });
}

function countBy(list: CarWithImages[], getKey: (car: CarWithImages) => string | null | undefined) {
  const map = new Map<string, number>();
  for (const item of list) {
    const raw = getKey(item);
    if (!raw) continue;
    map.set(raw, (map.get(raw) ?? 0) + 1);
  }
  return map;
}

export default function SalesDealerPage({
  sales,
  salesSlug,
  whatsappMessage,
  initialCars = [],
  initialNextCursor = null,
  sourceUrl
}: {
  sales: SalesSummary;
  salesSlug: string;
  whatsappMessage: string;
  initialCars?: CarWithImages[];
  initialNextCursor?: string | null;
  sourceUrl?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingStateKey = `m360:sales:${salesSlug}`;
  const listingCacheKey = `${listingStateKey}:carsCache`;
  const listingScrollKey = `${listingStateKey}:scrollY`;
  const listingRestoreKey = `${listingStateKey}:restore`;

  const urlKey = searchParams.toString();
  const initialBrand = (() => {
    const v = searchParams.get("brand");
    return v ? v : "all";
  })();
  const initialTransmission = (() => {
    const v = normalizeTransmissionParam(searchParams.get("transmission"));
    return v ? v : "all";
  })();
  const initialSort = (() => {
    const v = searchParams.get("sort");
    return v === "price_low" || v === "price_high" || v === "year_new" || v === "year_old" || v === "newest" ? v : "newest";
  })();
  const initialCondition = (() => {
    return parseVehicleCondition(searchParams.get("condition") ?? undefined) ?? "all";
  })();
  const initialPowertrain = (() => {
    return parsePowertrain(searchParams.get("powertrain") ?? undefined) ?? "all";
  })();

  const [filters, setFilters] = useState<Filters>(() => ({
    brand: initialBrand,
    transmission: initialTransmission,
    sort: initialSort,
    condition: initialCondition,
    powertrain: initialPowertrain
  }));

  const [messageOpen, setMessageOpen] = useState(false);
  const [prefillNonce, setPrefillNonce] = useState(0);
  const [prefill, setPrefill] = useState<{ carInterest?: string; message?: string } | null>(null);

  const [cars, setCars] = useState<CarWithImages[]>(() => (Array.isArray(initialCars) ? initialCars : []));
  const [nextCursor, setNextCursor] = useState<string | null>(() => (typeof initialNextCursor === "string" ? initialNextCursor : null));
  const [loadingInitial, setLoadingInitial] = useState(() => !(Array.isArray(initialCars) && initialCars.length > 0));
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [carsCount, setCarsCount] = useState<number | null>(typeof sales.carsCount === "number" ? sales.carsCount : null);
  const [promoCarsCount, setPromoCarsCount] = useState<number | null>(typeof sales.promoCarsCount === "number" ? sales.promoCarsCount : null);

  const suppressUrlSyncRef = useRef<string | null>(null);

  const updateFilters = useCallback((patch: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    if (suppressUrlSyncRef.current === urlKey) {
      suppressUrlSyncRef.current = null;
      return;
    }

    const nextBrand = searchParams.get("brand") || "all";
    const nextTransmission = normalizeTransmissionParam(searchParams.get("transmission")) || "all";
    const s = searchParams.get("sort");
    const nextSort: SortKey =
      s === "price_low" || s === "price_high" || s === "year_new" || s === "year_old" || s === "newest" ? s : "newest";
    const c = searchParams.get("condition");
    const nextCondition: ConditionFilter = parseVehicleCondition(c ?? undefined) ?? "all";
    const p = searchParams.get("powertrain");
    const nextPowertrain: PowertrainFilter = parsePowertrain(p ?? undefined) ?? "all";

    setFilters((prev) => {
      if (
        prev.brand === nextBrand &&
        prev.transmission === nextTransmission &&
        prev.sort === nextSort &&
        prev.condition === nextCondition &&
        prev.powertrain === nextPowertrain
      ) {
        return prev;
      }
      return {
        ...prev,
        brand: nextBrand,
        transmission: nextTransmission,
        sort: nextSort,
        condition: nextCondition,
        powertrain: nextPowertrain
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  useEffect(() => {
    const base = new URLSearchParams(searchParams.toString());
    const qs = new URLSearchParams(base.toString());
    const nextValues: Record<string, string> = {
      brand: filters.brand,
      transmission: filters.transmission,
      sort: filters.sort,
      condition: filters.condition,
      powertrain: filters.powertrain
    };

    for (const [key, value] of Object.entries(nextValues)) {
      if (!value || value === "all" || value === "newest") qs.delete(key);
      else qs.set(key, value);
    }

    const next = qs.toString();
    const current = base.toString();
    if (next === current) return;
    suppressUrlSyncRef.current = next;
    router.replace(next ? `?${next}` : "?", { scroll: false });
  }, [filters, router, urlKey]);

  const filteredCars = useMemo(() => {
    let list = applyFilters(cars, filters);

    switch (filters.sort) {
      case "price_low":
        list = list.slice().sort((a, b) => a.priceOtr - b.priceOtr);
        break;
      case "price_high":
        list = list.slice().sort((a, b) => b.priceOtr - a.priceOtr);
        break;
      case "year_new":
        list = list.slice().sort((a, b) => b.year - a.year);
        break;
      case "year_old":
        list = list.slice().sort((a, b) => a.year - b.year);
        break;
      case "newest":
      default:
        break;
    }
    return list;
  }, [cars, filters]);

  const brandCounts = useMemo(() => countBy(applyFilters(cars, filters, "brand"), (c) => c.brand), [cars, filters]);
  const transmissionCounts = useMemo(
    () => countBy(applyFilters(cars, filters, "transmission"), (c) => c.transmission),
    [cars, filters]
  );
  const conditionCounts = useMemo(
    () => countBy(applyFilters(cars, filters, "condition"), (c) => c.vehicleCondition),
    [cars, filters]
  );
  const powertrainCounts = useMemo(
    () => countBy(applyFilters(cars, filters, "powertrain"), (c) => c.powertrain),
    [cars, filters]
  );

  const allBrands = useMemo(() => {
    const set = new Set<string>();
    for (const c of cars) if (c.brand) set.add(c.brand);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [cars]);

  const allTransmissions = useMemo(() => {
    const set = new Set<string>();
    for (const c of cars) if (c.transmission) set.add(c.transmission);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [cars]);

  useEffect(() => {
    const patches: Partial<Filters> = {};

    if (filters.brand !== "all" && (brandCounts.get(filters.brand) ?? 0) === 0) {
      patches.brand = "all";
    }
    if (filters.transmission !== "all" && (transmissionCounts.get(filters.transmission) ?? 0) === 0) {
      patches.transmission = "all";
    }
    if (filters.condition !== "all" && (conditionCounts.get(filters.condition) ?? 0) === 0) {
      patches.condition = "all";
    }
    if (filters.powertrain !== "all" && (powertrainCounts.get(filters.powertrain) ?? 0) === 0) {
      patches.powertrain = "all";
    }

    if (Object.keys(patches).length === 0) return;
    updateFilters(patches);
  }, [brandCounts, conditionCounts, filters, powertrainCounts, transmissionCounts, updateFilters]);

  const waDigits = normalizePhoneToWaDigits(sales.whatsapp);
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${whatsappMessage}` : null;
  const callHref = sales.phone ? `tel:${sales.phone}` : null;

  const openMessage = (carInterest?: string) => {
    const next = prefillNonce + 1;
    setPrefillNonce(next);
    setPrefill(
      carInterest
        ? {
          carInterest,
          message: `Halo ${sales.name}, saya tertarik dengan ${carInterest}. Bisa info lebih lanjut?`
        }
        : { message: `Halo ${sales.name}, saya dapat info dari ${sourceUrl || "mobilhub.id"} dan ingin bertanya.` }
    );
    setMessageOpen(true);
  };

  useEffect(() => {
    if (!messageOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [messageOpen]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const cacheTtlMs = 5 * 60 * 1000;

    const hydrateFromCache = () => {
      try {
        const raw = sessionStorage.getItem(listingCacheKey);
        if (!raw) return false;
        const parsed = JSON.parse(raw) as any;
        const ts = typeof parsed?.ts === "number" ? parsed.ts : 0;
        const items = Array.isArray(parsed?.cars) ? (parsed.cars as CarWithImages[]) : null;
        if (!items || items.length === 0) return false;
        if (ts && Date.now() - ts > cacheTtlMs) return false;

        setCars(items);
        setNextCursor(typeof parsed?.nextCursor === "string" ? parsed.nextCursor : null);
        setLoadingInitial(false);
        setLoadError(null);
        return true;
      } catch {
        return false;
      }
    };

    const restoreScrollIfNeeded = () => {
      try {
        if (sessionStorage.getItem(listingRestoreKey) !== "1") return;
        sessionStorage.removeItem(listingRestoreKey);
        const y = Number(sessionStorage.getItem(listingScrollKey) ?? "NaN");
        if (!Number.isFinite(y) || y < 0) return;
        requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "auto" }));
      } catch { }
    };

    const hasCached = hydrateFromCache();
    restoreScrollIfNeeded();

    const loadAll = async () => {
      const started = performance.now();
      if (!hasCached && cars.length === 0) setLoadingInitial(true);
      setLoadError(null);
      if (!hasCached && cars.length === 0) setNextCursor(null);

      try {
        if (!hasCached && !(Array.isArray(initialCars) && initialCars.length > 0)) {
          try {
            const qs = new URLSearchParams({ limit: "24" });
            const res = await fetch(`/api/public/sales/${encodeURIComponent(salesSlug)}/initial?${qs.toString()}`, {
              cache: "force-cache",
              signal: controller.signal
            });
            const json = await res.json().catch(() => null);
            if (res.ok && json?.ok && json?.data) {
              const data = json.data as any;
              const items: CarWithImages[] = Array.isArray(data?.cars) ? data.cars : [];
              const cursorFromInitial = typeof data?.nextCursor === "string" ? data.nextCursor : null;
              if (typeof data?.totalCars === "number") setCarsCount(data.totalCars);
              if (typeof data?.promoCarsCount === "number") setPromoCarsCount(data.promoCarsCount);

              const seen = new Set<number>();
              const merged: CarWithImages[] = [];
              for (const c of items) {
                if (seen.has(c.id)) continue;
                seen.add(c.id);
                merged.push(c);
              }
              setCars(merged);
              setNextCursor(cursorFromInitial);
              setLoadingInitial(false);
            }
          } catch {
            // ignore; fallback to /cars below
          }
        }

        const baseUrl = `/api/public/sales/${encodeURIComponent(salesSlug)}/cars`;
        let cursor: string | null =
          !hasCached && Array.isArray(initialCars) && initialCars.length > 0
            ? (typeof initialNextCursor === "string" ? initialNextCursor : null)
            : null;
        let pageCount = 0;
        const maxPages = 6; // up to 144 items (MAX_LIMIT=24) for fast client-side filtering

        const merged: CarWithImages[] = [];
        const seen = new Set<number>();

        if (!hasCached && Array.isArray(initialCars) && initialCars.length > 0) {
          for (const c of initialCars) {
            if (seen.has(c.id)) continue;
            seen.add(c.id);
            merged.push(c);
          }
          setCars(merged);
          setNextCursor(cursor);
          setLoadingInitial(false);
          setLoadError(null);
        }

        if (!hasCached && cars.length > 0 && cursor === null) {
          cursor = typeof nextCursor === "string" ? nextCursor : null;
        }

        while (!cancelled && pageCount < maxPages) {
          const qs = new URLSearchParams({ limit: "24" });
          if (cursor) qs.set("cursor", cursor);

          const res = await fetch(`${baseUrl}?${qs.toString()}`, {
            cache: "no-store",
            signal: controller.signal
          });
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.error || "Gagal memuat listing");

          const items: CarWithImages[] = Array.isArray(json?.items) ? json.items : [];
          for (const c of items) {
            if (seen.has(c.id)) continue;
            seen.add(c.id);
            merged.push(c);
          }

          cursor = typeof json?.nextCursor === "string" ? json.nextCursor : null;
          pageCount += 1;

          // update UI as soon as first page lands (no blank listing)
          if (pageCount === 1 && !(Array.isArray(initialCars) && initialCars.length > 0)) {
            setCars(merged);
            setNextCursor(cursor);
            if (!hasCached) setLoadingInitial(false);
          }

          if (!cursor) break;
        }

        if (cancelled) return;
        setCars(merged);
        setNextCursor(cursor);

        if (process.env.NEXT_PUBLIC_PERF_LOG === "1") {
          const ms = performance.now() - started;
          // eslint-disable-next-line no-console
          console.log("[perf] public sales initial cars preload", { ms: Math.round(ms), count: merged.length });
        }
      } catch (e: any) {
        if (cancelled) return;
        if (controller.signal.aborted) return;
        if (!hasCached && !(Array.isArray(initialCars) && initialCars.length > 0)) {
          setLoadError(e?.message || "Gagal memuat listing");
        }
      } finally {
        if (cancelled) return;
        if (!hasCached && !(Array.isArray(initialCars) && initialCars.length > 0)) setLoadingInitial(false);
      }
    };

    loadAll();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [listingCacheKey, listingRestoreKey, listingScrollKey, salesSlug]);

  useEffect(() => {
    if (cars.length === 0) return;
    try {
      sessionStorage.setItem(
        listingCacheKey,
        JSON.stringify({
          ts: Date.now(),
          cars,
          nextCursor
        })
      );
    } catch { }
  }, [cars, listingCacheKey, nextCursor]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams({ limit: "24", cursor: nextCursor });
      const url = `/api/public/sales/${encodeURIComponent(salesSlug)}/cars?${qs.toString()}`;
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Gagal memuat listing");
      const newItems: CarWithImages[] = Array.isArray(json?.items) ? json.items : [];
      setCars((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        const merged = prev.slice();
        for (const c of newItems) if (!seen.has(c.id)) merged.push(c);
        return merged;
      });
      setNextCursor(typeof json?.nextCursor === "string" ? json.nextCursor : null);
    } catch (e: any) {
      setLoadError(e?.message || "Gagal memuat listing");
    } finally {
      setLoadingMore(false);
    }
  };

  const listing = (
    <section id="lihat-mobil" className="scroll-mt-24 space-y-4">
      <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-100">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))] lg:flex lg:flex-row lg:items-end">
            <div className="min-w-0 lg:min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Merek</label>
              <select
                value={filters.brand}
                onChange={(e) => {
                  updateFilters({ brand: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                {allBrands.map((b) => {
                  const count = brandCounts.get(b) ?? 0;
                  return (
                    <option key={b} value={b} disabled={count === 0}>
                      {b} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="min-w-0 lg:min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Transmisi</label>
              <select
                value={filters.transmission}
                onChange={(e) => {
                  updateFilters({ transmission: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                {allTransmissions.map((t) => {
                  const count = transmissionCounts.get(t) ?? 0;
                  return (
                    <option key={t} value={t} disabled={count === 0}>
                      {transmissionLabel(t)} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="min-w-0 lg:min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Kondisi</label>
              <select
                value={filters.condition}
                onChange={(e) => {
                  const v = (e.target.value as ConditionFilter) || "all";
                  updateFilters({ condition: v });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                <option value={VehicleCondition.BARU} disabled={(conditionCounts.get(VehicleCondition.BARU) ?? 0) === 0}>
                  Baru ({conditionCounts.get(VehicleCondition.BARU) ?? 0})
                </option>
                <option value={VehicleCondition.BEKAS} disabled={(conditionCounts.get(VehicleCondition.BEKAS) ?? 0) === 0}>
                  Bekas ({conditionCounts.get(VehicleCondition.BEKAS) ?? 0})
                </option>
              </select>
            </div>

            <div className="min-w-0 lg:min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Tipe Bahan Bakar</label>
              <select
                value={filters.powertrain}
                onChange={(e) => {
                  const v = (e.target.value as PowertrainFilter) || "all";
                  updateFilters({ powertrain: v });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                <option value={Powertrain.BENSIN} disabled={(powertrainCounts.get(Powertrain.BENSIN) ?? 0) === 0}>
                  Bensin ({powertrainCounts.get(Powertrain.BENSIN) ?? 0})
                </option>
                <option value={Powertrain.LISTRIK} disabled={(powertrainCounts.get(Powertrain.LISTRIK) ?? 0) === 0}>
                  Listrik ({powertrainCounts.get(Powertrain.LISTRIK) ?? 0})
                </option>
              </select>
            </div>
          </div>

          <div className="min-w-0 lg:min-w-[190px]">
            <label className="text-[11px] font-semibold text-slate-600">Urutkan</label>
            <select
              value={filters.sort}
              onChange={(e) => {
                const v = e.target.value as SortKey;
                updateFilters({ sort: v });
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="newest">Terbaru</option>
              <option value="price_low">Harga terendah</option>
              <option value="price_high">Harga tertinggi</option>
              <option value="year_new">Tahun terbaru</option>
              <option value="year_old">Tahun terlama</option>
            </select>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Menampilkan {filteredCars.length} dari {cars.length} unit.
        </p>

        <div className="mt-4">
          {loadingInitial && cars.length === 0 ? (
            <SkeletonListingGrid />
          ) : loadError ? (
            <div className="rounded-2xl bg-white p-4 text-sm text-slate-700 ring-1 ring-slate-100">
              <p className="font-semibold text-slate-900">Gagal memuat listing</p>
              <p className="mt-1 text-xs text-slate-500">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200"
              >
                Coba lagi
              </button>
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-6 text-sm text-slate-600 ring-1 ring-slate-100">
              Tidak ada unit untuk filter ini.
            </div>
          ) : (
            <>
              {loadingInitial && cars.length > 0 ? (
                <p className="mb-3 text-xs font-medium text-slate-500">Memfilter hasil...</p>
              ) : null}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {filteredCars.map((car, idx) => {
                  const carInterest = carInterestLabel(car);
                  const waCarHref =
                    waDigits
                      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                        `Halo ${sales.name}, saya dapat info dari web MobilHub dan tertarik dengan ${carInterest}.`
                      )}`
                      : null;

                  return (
                    <CarCard
                      key={car.id}
                      car={car}
                      salesPlan={sales.plan}
                      shimmerPromoBadge
                      showBrandLinks={false}
                      listingStateKey={listingStateKey}
                      priorityImage={idx === 0}
                      actions={
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openMessage(carInterest)}
                            className="rounded-xl bg-[var(--m360-primary)] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--m360-magenta-glow)] sm:px-3 sm:text-sm"
                          >
                            Kontak
                          </button>
                          {waCarHref ? (
                            <WhatsAppTrackedLink
                              salesId={sales.id}
                              carId={car.id}
                              entrypoint="CARD_CTA"
                              waUrl={waCarHref}
                              className="rounded-xl bg-[#25D366] px-2.5 py-2 text-center text-xs font-semibold text-white transition hover:bg-[#1EBE5D] sm:px-3 sm:text-sm"
                            >
                              <span className="sm:hidden">WA</span>
                              <span className="hidden sm:inline">WhatsApp</span>
                            </WhatsAppTrackedLink>
                          ) : (
                            <span className="rounded-xl bg-slate-100 px-2.5 py-2 text-center text-xs font-semibold text-slate-400 sm:px-3 sm:text-sm">
                              <span className="sm:hidden">WA</span>
                              <span className="hidden sm:inline">WhatsApp</span>
                            </span>
                          )}
                        </div>
                      }
                    />
                  );
                })}
              </div>

              {nextCursor && (
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore || loadingInitial}
                    className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-slate-100 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {loadingMore ? "Memproses..." : "Muat lebih banyak"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );

  return (
    <div className="bg-[linear-gradient(180deg,var(--m360-dark-purple)_0%,rgba(232,75,95,0.14)_36%,var(--m360-bg-soft)_100%)] pb-5 lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        {/* Desktop header card */}
        <section id="profil" className="hidden scroll-mt-24 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 lg:block">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                  alt={sales.name}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <h1 className="flex items-center gap-1.5 truncate text-lg font-semibold text-slate-900">
                    {sales.name}
                    <svg aria-label="Verified" className="h-4 w-4 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.413-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .495.083.965.238 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06.294-.294.77-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" />
                    </svg>
                  </h1>
                  <p className="truncate text-sm text-slate-600">
                    {sales.dealership || "Sales Mobil"} • {sales.city || "Indonesia"}
                  </p>
                  {sales.bio && <p className="mt-1 text-sm text-slate-600">{sales.bio}</p>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {waHref && (
                <WhatsAppTrackedLink
                  salesId={sales.id}
                  entrypoint="SALES_CARD"
                  waUrl={waHref}
                  className="rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1EBE5D]"
                >
                  WhatsApp
                </WhatsAppTrackedLink>
              )}
              {callHref && (
                <a
                  href={callHref}
                  className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
                >
                  Telepon
                </a>
              )}
              <button
                type="button"
                onClick={() => openMessage()}
                className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
              >
                Kirim pesan
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Unit tersedia</p>
              {typeof carsCount === "number" ? (
                <p className="text-lg font-semibold text-slate-900">{carsCount}</p>
              ) : (
                <div className="mt-1 h-6 w-10 rounded bg-slate-200" aria-hidden="true" />
              )}
            </div>
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Promo Aktif</p>
              {typeof promoCarsCount === "number" ? (
                <p className="text-lg font-semibold text-slate-900">{promoCarsCount}</p>
              ) : (
                <div className="mt-1 h-6 w-10 rounded bg-slate-200" aria-hidden="true" />
              )}
            </div>
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Testimoni</p>
              <p className="text-lg font-semibold text-slate-900">{sales.testimonialsCount}</p>
            </div>
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Kota</p>
              <p className="truncate text-sm font-semibold text-slate-900">{sales.city || "-"}</p>
            </div>
          </div>
        </section>

        {/* Mobile: listing first, then profile card */}
        <div className="mt-4 grid gap-5 lg:hidden">
          {listing}

          <section id="profil" className="scroll-mt-24 space-y-4">
            <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                  alt={sales.name}
                  className="h-12 w-12 rounded-2xl object-cover ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <h2 className="flex items-center gap-1.5 truncate text-base font-semibold text-slate-900">
                    {sales.name}
                    <svg aria-label="Verified" className="h-3.5 w-3.5 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.413-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .495.083.965.238 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06.294-.294.77-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" />
                    </svg>
                  </h2>
                  <p className="truncate text-xs text-slate-600">
                    {sales.dealership || "Sales Mobil"} • {sales.city || "Indonesia"}
                  </p>
                </div>
              </div>

              {sales.bio && <p className="mt-3 text-sm text-slate-600">{sales.bio}</p>}

              <div className="mt-4 grid gap-2">
                {waHref && (
                  <WhatsAppTrackedLink
                    salesId={sales.id}
                    entrypoint="SALES_CARD"
                    waUrl={waHref}
                    className="inline-flex items-center justify-center rounded-2xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1EBE5D]"
                  >
                    WhatsApp
                  </WhatsAppTrackedLink>
                )}
                {callHref && (
                  <a
                    href={callHref}
                    className="inline-flex items-center justify-center rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-200"
                  >
                    Kontak
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openMessage()}
                  className="inline-flex items-center justify-center rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-200"
                >
                  Kirim pesan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Unit tersedia</p>
                {typeof carsCount === "number" ? (
                  <p className="text-lg font-semibold text-slate-900">{carsCount}</p>
                ) : (
                  <div className="mt-1 h-6 w-10 rounded bg-slate-200" aria-hidden="true" />
                )}
              </div>
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Promo Aktif</p>
                {typeof promoCarsCount === "number" ? (
                  <p className="text-lg font-semibold text-slate-900">{promoCarsCount}</p>
                ) : (
                  <div className="mt-1 h-6 w-10 rounded bg-slate-200" aria-hidden="true" />
                )}
              </div>
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Testimoni</p>
                <p className="text-lg font-semibold text-slate-900">{sales.testimonialsCount}</p>
              </div>
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Kota</p>
                <p className="truncate text-sm font-semibold text-slate-900">{sales.city || "-"}</p>
              </div>
            </div>
          </section>
        </div>

        {/* Desktop: listing section is #2 */}
        <div className="mt-6 hidden space-y-6 lg:block">
          {listing}
        </div>
      </div >

      {/* Floating WhatsApp (desktop) */}
      {
        waHref && (
          <WhatsAppTrackedLink
            salesId={sales.id}
            entrypoint="FLOATING_WA"
            waUrl={waHref}
            className="fixed bottom-6 right-6 z-40 hidden h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:bg-[#1EBE5D] motion-safe:animate-bounce lg:inline-flex"
          >
            <span className="sr-only">WhatsApp</span>
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
              <path
                fill="currentColor"
                d="M20.52 3.49A11.89 11.89 0 0012.06 0C5.5.03.18 5.37.2 11.93c0 2.1.56 4.15 1.62 5.95L0 24l6.28-1.65a11.88 11.88 0 005.73 1.46h.01c6.56 0 11.9-5.34 11.92-11.9a11.85 11.85 0 00-3.42-8.42zM12.01 21.8h-.01a9.9 9.9 0 01-5.05-1.39l-.36-.21-3.73.98.99-3.64-.23-.37a9.88 9.88 0 01-1.52-5.25c-.02-5.46 4.4-9.91 9.86-9.93a9.88 9.88 0 017.01 2.91 9.86 9.86 0 012.91 7.01c-.02 5.46-4.48 9.89-9.87 9.89zm5.73-7.83c-.31-.16-1.84-.91-2.13-1.02-.29-.11-.5-.16-.71.16-.21.31-.82 1.02-1 1.23-.19.21-.37.23-.68.08-.31-.16-1.32-.49-2.51-1.56-.93-.83-1.56-1.86-1.74-2.17-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.52.11-.21.06-.39-.03-.55-.08-.16-.71-1.7-.97-2.33-.26-.63-.52-.54-.71-.55-.18-.01-.39-.01-.6-.01-.21 0-.55.08-.84.39-.29.31-1.1 1.07-1.1 2.61 0 1.54 1.13 3.03 1.29 3.24.16.21 2.22 3.39 5.37 4.75.75.32 1.33.51 1.78.65.75.24 1.44.21 1.98.13.6-.09 1.84-.75 2.1-1.47.26-.71.26-1.31.18-1.47-.08-.16-.29-.26-.6-.42z"
              />
            </svg>
          </WhatsAppTrackedLink>
        )
      }

      {/* Mobile sticky bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2">
          {waHref && (
            <WhatsAppTrackedLink
              salesId={sales.id}
              entrypoint="FLOATING_WA"
              waUrl={waHref}
              className="flex-1 rounded-2xl bg-[#25D366] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#1EBE5D]"
            >
              WhatsApp
            </WhatsAppTrackedLink>
          )}
          {callHref && (
            <a
              href={callHref}
              className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
            >
              Kontak
            </a>
          )}
          <button
            type="button"
            onClick={() => openMessage()}
            className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
          >
            Pesan
          </button>
        </div>
      </div>

      {/* Popup form (mobile bottom sheet, desktop modal) */}
      {
        messageOpen && (
          <div className="fixed inset-0 z-50">
            <button
              type="button"
              aria-label="Tutup"
              className="absolute inset-0 bg-slate-950/50"
              onClick={() => setMessageOpen(false)}
            />
            <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:left-1/2 lg:top-1/2 lg:bottom-auto lg:max-h-[80vh] lg:w-[520px] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-3xl lg:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Kirim pesan ke {sales.name}</p>
                  <p className="text-xs text-slate-500">Sales akan menghubungi Anda secepatnya.</p>
                </div>
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  onClick={() => setMessageOpen(false)}
                >
                  Tutup
                </button>
              </div>

              <div className="mt-4">
                <LeadForm salesId={sales.id} source="lead-popup" prefill={prefill} prefillNonce={prefillNonce} />
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}
