"use client";

import { useMemo, useState } from "react";
import LeadForm from "../forms/lead-form";
import Button from "../ui/button";
import CarCard, { type CarWithImages } from "../sales/car-card";
import { cn } from "../../lib/utils";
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
  email: string | null;
};

type PriceBucket = "all" | "lt200" | "200to400" | "gt400";
type YearBucket = "all" | "gte2022" | "2018to2021" | "lt2018";

function carLabel(car: CarWithImages) {
  return `${car.brand} ${car.model} ${car.year}`;
}

function bucketPrice(priceOtr: number): Exclude<PriceBucket, "all"> {
  if (priceOtr < 200_000_000) return "lt200";
  if (priceOtr <= 400_000_000) return "200to400";
  return "gt400";
}

function bucketYear(year: number): Exclude<YearBucket, "all"> {
  if (year >= 2022) return "gte2022";
  if (year >= 2018) return "2018to2021";
  return "lt2018";
}

export default function SalesAboveFold({
  sales,
  cars,
  whatsappMessage
}: {
  sales: SalesSummary;
  cars: CarWithImages[];
  whatsappMessage: string;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [prefillNonce, setPrefillNonce] = useState(0);
  const [prefill, setPrefill] = useState<{ carInterest?: string; message?: string } | null>(null);

  const [brand, setBrand] = useState<string>("all");
  const [price, setPrice] = useState<PriceBucket>("all");
  const [year, setYear] = useState<YearBucket>("all");
  const [transmission, setTransmission] = useState<string>("all");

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
    return cars.filter((c) => {
      if (brand !== "all" && c.brand !== brand) return false;
      if (transmission !== "all" && c.transmission !== transmission) return false;
      if (price !== "all" && bucketPrice(c.priceOtr) !== price) return false;
      if (year !== "all" && bucketYear(c.year) !== year) return false;
      return true;
    });
  }, [cars, brand, transmission, price, year]);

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
    setDrawerOpen(true);
  };

  const waDigits = normalizePhoneToWaDigits(sales.whatsapp);
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${whatsappMessage}` : null;
  const callHref = sales.phone ? `tel:${sales.phone}` : null;

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      {/* PROFILE (compact, mobile-first) */}
      <section id="profil" className="px-4 pt-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-3xl bg-white/95 p-4 shadow-[0_18px_45px_-26px_rgba(37,15,70,0.25)] ring-1 ring-[var(--m360-soft-silver)] lg:col-span-8 lg:p-6">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                  alt={sales.name}
                  className="h-12 w-12 rounded-2xl object-cover ring-1 ring-[var(--m360-soft-silver)]"
                />
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-semibold text-slate-900">{sales.name}</h1>
                  <p className="truncate text-xs text-slate-600">
                    {sales.dealership || "Sales Mobil"} • {sales.city || "Indonesia"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {sales.bio || "Siap membantu Anda menemukan mobil terbaik tanpa ribet."}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {waHref && (
                  <WhatsAppTrackedLink
                    salesId={sales.id}
                    entrypoint="SALES_CARD"
                    waUrl={waHref}
                    className="inline-flex items-center justify-center rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1EBE5D]"
                  >
                    WhatsApp
                  </WhatsAppTrackedLink>
                )}
                {callHref && (
                  <a
                    href={callHref}
                    className="inline-flex items-center justify-center rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-200"
                  >
                    Telepon
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openMessage()}
                  className="inline-flex items-center justify-center rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-200"
                >
                  Kirim pesan
                </button>
              </div>
            </div>

            {/* DESKTOP sticky contact card */}
            <div className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-20 rounded-3xl bg-white/95 p-5 shadow-[0_18px_45px_-26px_rgba(37,15,70,0.25)] ring-1 ring-[var(--m360-soft-silver)]">
                <p className="text-sm font-semibold text-slate-900">Kontak cepat</p>
                <p className="mt-1 text-xs text-slate-600">WA/Telepon selalu siap untuk bantu.</p>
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
                  <Button type="button" variant="secondary" onClick={() => openMessage()} className="rounded-2xl py-3">
                    Kirim pesan
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LISTING */}
      <section id="katalog" className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">
                Unit tersedia
              </p>
              <h2 className="text-xl font-semibold text-slate-900">
                Unit tersedia ({cars.length})
              </h2>
            </div>
            <p className="text-xs text-slate-500">Harga cash / OTR</p>
          </div>

          {/* quick filters (chips) */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-2 text-xs font-semibold [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setBrand("all")}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 ring-1 ring-slate-200",
                brand === "all" ? "bg-[var(--m360-primary)] text-white ring-transparent" : "bg-white text-slate-700"
              )}
            >
              Semua Brand
            </button>
            {brands.slice(0, 8).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBrand((prev) => (prev === b ? "all" : b))}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 ring-1 ring-slate-200",
                  brand === b ? "bg-[var(--m360-primary)] text-white ring-transparent" : "bg-white text-slate-700"
                )}
              >
                {b}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPrice((p) => (p === "all" ? "lt200" : "all"))}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 ring-1 ring-slate-200",
                price !== "all" ? "bg-[var(--m360-primary)] text-white ring-transparent" : "bg-white text-slate-700"
              )}
            >
              Harga
            </button>

            <button
              type="button"
              onClick={() => setYear((y) => (y === "all" ? "gte2022" : "all"))}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 ring-1 ring-slate-200",
                year !== "all" ? "bg-[var(--m360-primary)] text-white ring-transparent" : "bg-white text-slate-700"
              )}
            >
              Tahun
            </button>

            {transmissions.length > 0 && (
              <button
                type="button"
                onClick={() => setTransmission((t) => (t === "all" ? transmissions[0] : "all"))}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 ring-1 ring-slate-200",
                  transmission !== "all" ? "bg-[var(--m360-primary)] text-white ring-transparent" : "bg-white text-slate-700"
                )}
              >
                Transmisi
              </button>
            )}
          </div>

          {filteredCars.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Tidak ada unit untuk filter ini.</p>
          ) : (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCars.map((car) => (
                <div key={car.id} className="h-full">
                  <CarCard car={car} showBrandLinks={false} />
                  <button
                    type="button"
                    onClick={() => openMessage(carLabel(car))}
                    className="mt-2 w-full rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
                  >
                    Tanya unit ini
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sticky bottom bar (mobile) */}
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

      {/* Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Tutup"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-3xl bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Kirim pesan ke {sales.name}</p>
                <p className="text-xs text-slate-500">Sales akan menghubungi Anda secepatnya.</p>
              </div>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                onClick={() => setDrawerOpen(false)}
              >
                Tutup
              </button>
            </div>

            <div className="mt-4">
              <LeadForm
                salesId={sales.id}
                source="profile-drawer"
                prefill={prefill}
                prefillNonce={prefillNonce}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
