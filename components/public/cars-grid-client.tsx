"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CarCard, { type CarWithImages } from "../sales/car-card";
import { SkeletonListingGrid } from "../ui/skeletons";
import { Powertrain, VehicleCondition } from "@prisma/client";
import { parsePowertrain, parseVehicleCondition } from "../../lib/car-enums";
import WhatsAppTrackedLink from "./whatsapp-tracked-link";
import { normalizePhoneToWaDigits } from "../../lib/phone";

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

export default function CarsGridClient({
  salesId,
  salesName,
  salesWhatsapp,
  salesPhone,
  salesSlug,
  whatsappMessage,
  onContact
}: {
  salesId: number;
  salesName: string;
  salesWhatsapp: string | null;
  salesPhone: string | null;
  salesSlug: string;
  whatsappMessage: string;
  onContact: (carInterest?: string) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const listingStateKey = `m360:sales:${salesSlug}`;
  const listingCacheKey = `${listingStateKey}:carsCache`;
  const listingScrollKey = `${listingStateKey}:scrollY`;
  const listingRestoreKey = `${listingStateKey}:restore`;

  const urlKey = searchParams.toString();

  const initialBrand = searchParams.get("brand") || "all";
  const initialTransmission = normalizeTransmissionParam(searchParams.get("transmission")) || "all";
  const initialSort = (() => {
    const v = searchParams.get("sort");
    return v === "price_low" || v === "price_high" || v === "year_new" || v === "year_old" || v === "newest" ? v : "newest";
  })();
  const initialCondition = parseVehicleCondition(searchParams.get("condition") ?? undefined) ?? "all";
  const initialPowertrain = parsePowertrain(searchParams.get("powertrain") ?? undefined) ?? "all";

  const [filters, setFilters] = useState<Filters>(() => ({
    brand: initialBrand,
    transmission: initialTransmission,
    sort: initialSort,
    condition: initialCondition,
    powertrain: initialPowertrain
  }));

  const [cars, setCars] = useState<CarWithImages[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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

    if (filters.brand !== "all" && (brandCounts.get(filters.brand) ?? 0) === 0) patches.brand = "all";
    if (filters.transmission !== "all" && (transmissionCounts.get(filters.transmission) ?? 0) === 0) patches.transmission = "all";
    if (filters.condition !== "all" && (conditionCounts.get(filters.condition) ?? 0) === 0) patches.condition = "all";
    if (filters.powertrain !== "all" && (powertrainCounts.get(filters.powertrain) ?? 0) === 0) patches.powertrain = "all";

    if (Object.keys(patches).length === 0) return;
    updateFilters(patches);
  }, [brandCounts, conditionCounts, filters, powertrainCounts, transmissionCounts, updateFilters]);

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
      } catch {}
    };

    const hasCached = hydrateFromCache();
    restoreScrollIfNeeded();

    const loadAll = async () => {
      const started = performance.now();
      if (!hasCached) setLoadingInitial(true);
      setLoadError(null);
      if (!hasCached) setNextCursor(null);

      try {
        const baseUrl = `/api/public/sales/${encodeURIComponent(salesSlug)}/cars`;
        let cursor: string | null = null;
        let pageCount = 0;
        const maxPages = 6;

        const merged: CarWithImages[] = [];
        const seen = new Set<number>();

        while (!cancelled && pageCount < maxPages) {
          const qs = new URLSearchParams({ limit: "24" });
          if (cursor) qs.set("cursor", cursor);

          const res = await fetch(`${baseUrl}?${qs.toString()}`, { cache: "force-cache", signal: controller.signal });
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

          if (pageCount === 1) {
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
        if (!hasCached) setLoadError(e?.message || "Gagal memuat listing");
      } finally {
        if (cancelled) return;
        if (!hasCached) setLoadingInitial(false);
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
    } catch {}
  }, [cars, listingCacheKey, nextCursor]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams({ limit: "24", cursor: nextCursor });
      const url = `/api/public/sales/${encodeURIComponent(salesSlug)}/cars?${qs.toString()}`;
      const res = await fetch(url, { cache: "force-cache" });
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

  const waDigits = normalizePhoneToWaDigits(salesWhatsapp);
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${whatsappMessage}` : null;
  const callHref = salesPhone ? `tel:${salesPhone}` : null;

  return (
    <section id="lihat-mobil" className="scroll-mt-24 space-y-4">
      <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-100">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))] lg:flex lg:flex-row lg:items-end">
            <div className="min-w-0 lg:min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Brand</label>
              <select
                value={filters.brand}
                onChange={(e) => updateFilters({ brand: e.target.value })}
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
                onChange={(e) => updateFilters({ transmission: e.target.value })}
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
                onChange={(e) => updateFilters({ condition: (e.target.value as ConditionFilter) || "all" })}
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
                onChange={(e) => updateFilters({ powertrain: (e.target.value as PowertrainFilter) || "all" })}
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
              onChange={(e) => updateFilters({ sort: e.target.value as SortKey })}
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
              {loadingInitial && cars.length > 0 ? <p className="mb-3 text-xs font-medium text-slate-500">Memfilter hasil...</p> : null}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {filteredCars.map((car, idx) => {
                  const carInterest = carInterestLabel(car);
                  const waCarDigits = normalizePhoneToWaDigits(salesWhatsapp);
                  const waCarHref = waCarDigits
                    ? `https://wa.me/${waCarDigits}?text=${encodeURIComponent(`Halo ${salesName}, saya tertarik dengan ${carInterest}.`)}`
                    : null;

                  return (
                    <CarCard
                      key={car.id}
                      car={car}
                      showBrandLinks={false}
                      listingStateKey={listingStateKey}
                      priorityImage={idx === 0}
                      actions={
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onContact(carInterest)}
                            className="rounded-xl bg-[var(--m360-primary)] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--m360-magenta-glow)] sm:px-3 sm:text-sm"
                          >
                            Kontak
                          </button>
                          {waCarHref ? (
                            <WhatsAppTrackedLink
                              salesId={salesId}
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

      {/* Extra quick CTAs for mobile (keeps perceived speed while listing loads) */}
      <div className="mt-2 flex gap-2 lg:hidden">
        {waHref ? (
          <WhatsAppTrackedLink
            salesId={salesId}
            entrypoint="LISTING_WA"
            waUrl={waHref}
            className="flex-1 rounded-2xl bg-[#25D366] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#1EBE5D]"
          >
            WhatsApp
          </WhatsAppTrackedLink>
        ) : null}
        {callHref ? (
          <a
            href={callHref}
            className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
          >
            Telepon
          </a>
        ) : null}
      </div>
    </section>
  );
}
