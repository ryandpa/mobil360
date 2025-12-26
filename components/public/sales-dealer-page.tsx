"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CarCard, { type CarWithImages } from "../sales/car-card";
import LeadForm from "../forms/lead-form";
import { SkeletonListingGrid } from "../ui/skeletons";
import { Powertrain, VehicleCondition } from "@prisma/client";
import { parsePowertrain, parseVehicleCondition } from "../../lib/car-enums";
import WhatsAppTrackedLink from "./whatsapp-tracked-link";

type SalesSummary = {
  id: number;
  name: string;
  city: string | null;
  dealership: string | null;
  bio: string | null;
  photoUrl: string | null;
  whatsapp: string | null;
  phone: string | null;
  promosCount: number;
  testimonialsCount: number;
  carsCount: number;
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

export default function SalesDealerPage({
  sales,
  salesSlug,
  whatsappMessage
}: {
  sales: SalesSummary;
  salesSlug: string;
  whatsappMessage: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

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

  const [messageOpen, setMessageOpen] = useState(false);
  const [prefillNonce, setPrefillNonce] = useState(0);
  const [prefill, setPrefill] = useState<{ carInterest?: string; message?: string } | null>(null);

  const [cars, setCars] = useState<CarWithImages[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [brand, setBrand] = useState<string>(initialBrand);
  const [transmission, setTransmission] = useState<string>(initialTransmission);
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [condition, setCondition] = useState<ConditionFilter>(initialCondition);
  const [powertrain, setPowertrain] = useState<PowertrainFilter>(initialPowertrain);

  const syncUrl = (patch: Record<string, string | null>) => {
    const qs = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value || value === "all" || value === "newest") qs.delete(key);
      else qs.set(key, value);
    }
    const next = qs.toString();
    router.replace(next ? `?${next}` : "?", { scroll: false });
  };

  useEffect(() => {
    const nextBrand = searchParams.get("brand") || "all";
    const nextTransmission = normalizeTransmissionParam(searchParams.get("transmission")) || "all";
    const s = searchParams.get("sort");
    const nextSort: SortKey =
      s === "price_low" || s === "price_high" || s === "year_new" || s === "year_old" || s === "newest" ? s : "newest";
    const c = searchParams.get("condition");
    const nextCondition: ConditionFilter = parseVehicleCondition(c ?? undefined) ?? "all";
    const p = searchParams.get("powertrain");
    const nextPowertrain: PowertrainFilter = parsePowertrain(p ?? undefined) ?? "all";

    setBrand(nextBrand);
    setTransmission(nextTransmission);
    setSort(nextSort);
    setCondition(nextCondition);
    setPowertrain(nextPowertrain);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const c of cars) if (c.brand) set.add(c.brand);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [cars]);

  const transmissions = useMemo(() => {
    const set = new Set<string>();
    for (const c of cars) if (c.transmission) set.add(c.transmission);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [cars]);

  const filteredCars = useMemo(() => {
    let list = cars.slice();
    if (brand !== "all") list = list.filter((c) => c.brand === brand);
    if (transmission !== "all") list = list.filter((c) => c.transmission === transmission);

    switch (sort) {
      case "price_low":
        list.sort((a, b) => a.priceOtr - b.priceOtr);
        break;
      case "price_high":
        list.sort((a, b) => b.priceOtr - a.priceOtr);
        break;
      case "year_new":
        list.sort((a, b) => b.year - a.year);
        break;
      case "year_old":
        list.sort((a, b) => a.year - b.year);
        break;
      case "newest":
      default:
        break;
    }
    return list;
  }, [cars, brand, transmission, sort]);

  const waHref = sales.whatsapp ? `https://wa.me/${sales.whatsapp}?text=${whatsappMessage}` : null;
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
        : { message: `Halo ${sales.name}, saya dapat info dari mobilhub.id dan ingin bertanya.` }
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
    let cancelled = false;
    const load = async () => {
      const started = performance.now();
      setLoadingInitial(true);
      setLoadError(null);
      try {
        const qs = new URLSearchParams({ limit: "12" });
        if (condition !== "all") qs.set("condition", condition);
        if (powertrain !== "all") qs.set("powertrain", powertrain);

        const res = await fetch(`/api/public/sales/${encodeURIComponent(salesSlug)}/cars?${qs.toString()}`, {
          cache: "force-cache"
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || "Gagal memuat listing");
        if (cancelled) return;
        setCars(Array.isArray(json?.items) ? json.items : []);
        setNextCursor(typeof json?.nextCursor === "string" ? json.nextCursor : null);

        if (process.env.NEXT_PUBLIC_PERF_LOG === "1") {
          const ms = performance.now() - started;
          // eslint-disable-next-line no-console
          console.log("[perf] public sales initial cars fetch", { ms: Math.round(ms), count: json?.items?.length ?? 0 });
        }
      } catch (e: any) {
        if (cancelled) return;
        setLoadError(e?.message || "Gagal memuat listing");
      } finally {
        if (cancelled) return;
        setLoadingInitial(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [salesSlug, condition, powertrain]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams({ limit: "12", cursor: nextCursor });
      if (condition !== "all") qs.set("condition", condition);
      if (powertrain !== "all") qs.set("powertrain", powertrain);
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

  const listing = (
    <section id="katalog" className="space-y-4">
      <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-100">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Merek</label>
              <select
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  syncUrl({ brand: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Transmisi</label>
              <select
                value={transmission}
                onChange={(e) => {
                  setTransmission(e.target.value);
                  syncUrl({ transmission: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                {transmissions.map((t) => (
                  <option key={t} value={t}>
                    {transmissionLabel(t)}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Kondisi</label>
              <select
                value={condition}
                onChange={(e) => {
                  const v = (e.target.value as ConditionFilter) || "all";
                  setCondition(v);
                  setCars([]);
                  setNextCursor(null);
                  syncUrl({ condition: v });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                <option value={VehicleCondition.BARU}>Baru</option>
                <option value={VehicleCondition.BEKAS}>Bekas</option>
              </select>
            </div>

            <div className="min-w-[170px]">
              <label className="text-[11px] font-semibold text-slate-600">Tipe Bahan Bakar</label>
              <select
                value={powertrain}
                onChange={(e) => {
                  const v = (e.target.value as PowertrainFilter) || "all";
                  setPowertrain(v);
                  setCars([]);
                  setNextCursor(null);
                  syncUrl({ powertrain: v });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                <option value={Powertrain.BENSIN}>Bensin</option>
                <option value={Powertrain.LISTRIK}>Listrik</option>
              </select>
            </div>
          </div>

          <div className="min-w-[190px]">
            <label className="text-[11px] font-semibold text-slate-600">Urutkan</label>
            <select
              value={sort}
              onChange={(e) => {
                const v = e.target.value as SortKey;
                setSort(v);
                syncUrl({ sort: v });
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
          {loadingInitial ? (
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
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {filteredCars.map((car) => {
                  const carInterest = carInterestLabel(car);
                  const waCarHref =
                    sales.whatsapp
                      ? `https://wa.me/${sales.whatsapp}?text=${encodeURIComponent(
                          `Halo ${sales.name}, saya tertarik dengan ${carInterest}.`
                        )}`
                      : null;

                  return (
                    <CarCard
                      key={car.id}
                      car={car}
                      showBrandLinks={false}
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
                    disabled={loadingMore}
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
        <section id="profil" className="hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 lg:block">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                alt={sales.name}
                className="h-14 w-14 rounded-2xl object-cover ring-1 ring-slate-200"
              />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold text-slate-900">{sales.name}</h1>
                <p className="truncate text-sm text-slate-600">
                  {sales.dealership || "Sales Mobil"} • {sales.city || "Indonesia"}
                </p>
                {sales.bio && <p className="mt-1 line-clamp-1 text-sm text-slate-600">{sales.bio}</p>}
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

          <div className="mt-4 grid grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Unit tersedia</p>
              <p className="text-lg font-semibold text-slate-900">{sales.carsCount}</p>
            </div>
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Promo aktif</p>
              <p className="text-lg font-semibold text-slate-900">{sales.promosCount}</p>
            </div>
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Testimoni</p>
              <p className="text-lg font-semibold text-slate-900">{sales.testimonialsCount}</p>
            </div>
            <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
              <p className="text-[11px] text-slate-500">Kota</p>
              <p className="truncate text-lg font-semibold text-slate-900">{sales.city || "-"}</p>
            </div>
          </div>
        </section>

        {/* Mobile: listing first, then profile card */}
        <div className="mt-4 grid gap-5 lg:hidden">
          {listing}

          <section id="profil" className="space-y-4">
            <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                  alt={sales.name}
                  className="h-12 w-12 rounded-2xl object-cover ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-slate-900">{sales.name}</h2>
                  <p className="truncate text-xs text-slate-600">
                    {sales.dealership || "Sales Mobil"} • {sales.city || "Indonesia"}
                  </p>
                </div>
              </div>

              {sales.bio && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{sales.bio}</p>}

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
                    Telepon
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

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Unit tersedia</p>
                <p className="text-lg font-semibold text-slate-900">{sales.carsCount}</p>
              </div>
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Promo aktif</p>
                <p className="text-lg font-semibold text-slate-900">{sales.promosCount}</p>
              </div>
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Testimoni</p>
                <p className="text-lg font-semibold text-slate-900">{sales.testimonialsCount}</p>
              </div>
              <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                <p className="text-[11px] text-slate-500">Kota</p>
                <p className="truncate text-lg font-semibold text-slate-900">{sales.city || "-"}</p>
              </div>
            </div>
          </section>
        </div>

        {/* Desktop: listing section is #2 */}
        <div className="mt-6 hidden space-y-6 lg:block">
          {listing}
        </div>
      </div>

      {/* Floating WhatsApp (desktop) */}
      {waHref && (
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
      )}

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
              Telepon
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
      {messageOpen && (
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
              <LeadForm salesId={sales.id} source="profile-popup" prefill={prefill} prefillNonce={prefillNonce} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
