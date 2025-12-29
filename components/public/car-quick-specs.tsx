 "use client";

import { Powertrain, Transmission, VehicleCondition } from "@prisma/client";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../lib/utils";

type SpecItem = { key: string; label: string; value: string; icon: IconName };
type IconName =
  | "shield"
  | "calendar"
  | "palette"
  | "fuel"
  | "zap"
  | "settings"
  | "gauge"
  | "users"
  | "gaugeCircle";

function Icon({ name }: { name: IconName }) {
  const common = "h-4 w-4 text-slate-700";
  switch (name) {
    case "shield":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M12 2l7 4v6c0 5-3 9-7 10-4-1-7-5-7-10V6l7-4Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 12.2l2.3 2.3 4.8-5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "calendar":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M7 3v3M17 3v3M4.5 8.2h15"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M6.5 5.5h11A2.5 2.5 0 0 1 20 8v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19V8A2.5 2.5 0 0 1 6.5 5.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "palette":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M12 3a9 9 0 1 0 0 18h2.2a2.8 2.8 0 0 0 0-5.6H13a2 2 0 0 1 0-4h3.2A4.8 4.8 0 0 0 12 3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M8.5 10.2h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M7.6 14h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M11 8.4h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "fuel":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M6 3h7v8H6V3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M6 11v10h9a3 3 0 0 0 3-3v-7l-2-2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M14 6h2l2 2v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "zap":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M13 2L4 14h7l-1 8 10-14h-7l0-6Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M19.4 15a8 8 0 0 0 .1-2l2-1.2-2-3.6-2.3.7a7.6 7.6 0 0 0-1.7-1L15 5.4h-6L8.5 7.9a7.6 7.6 0 0 0-1.7 1l-2.3-.7-2 3.6L4.5 13a8 8 0 0 0 .1 2l-2 1.2 2 3.6 2.3-.7a7.6 7.6 0 0 0 1.7 1L9 22.6h6l.5-2.5a7.6 7.6 0 0 0 1.7-1l2.3.7 2-3.6-2.1-1.2Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "gauge":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M5.5 18a8.5 8.5 0 1 1 13 0"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M12 13l4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "users":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M16.5 21v-1.2a3.8 3.8 0 0 0-3.8-3.8H7.8A3.8 3.8 0 0 0 4 19.8V21"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M10.3 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M20 21v-1a3.5 3.5 0 0 0-2.7-3.4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "gaugeCircle":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={common} fill="none">
          <path
            d="M12 21a9 9 0 1 0-9-9 9 9 0 0 0 9 9Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path d="M12 12l3.8-2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

function transmissionLabel(value: Transmission | null | undefined) {
  if (!value) return "-";
  return value === Transmission.MANUAL ? "Manual" : "Automatic";
}

function conditionLabel(value: VehicleCondition | null | undefined) {
  if (!value) return "-";
  return value === VehicleCondition.BARU ? "Baru" : "Bekas";
}

function powertrainLabel(value: Powertrain | null | undefined) {
  if (!value) return "-";
  return value === Powertrain.LISTRIK ? "Listrik" : "Bensin";
}

export default function CarQuickSpecs({
  vehicleCondition,
  year,
  color,
  powertrain,
  transmission,
  mileageKm,
  passengerCount,
  engineCapacityCc
}: {
  vehicleCondition: VehicleCondition | null | undefined;
  year: number;
  color: string | null | undefined;
  powertrain: Powertrain | null | undefined;
  transmission: Transmission | null | undefined;
  mileageKm: number | null | undefined;
  passengerCount: number | null | undefined;
  engineCapacityCc: number | null | undefined;
}) {
  const items: SpecItem[] = useMemo(
    () => [
    { key: "condition", label: "Kondisi", value: conditionLabel(vehicleCondition), icon: "shield" },
    { key: "year", label: "Tahun", value: String(year), icon: "calendar" },
    ...(color ? [{ key: "color", label: "Warna", value: color, icon: "palette" as const }] : []),
    {
      key: "powertrain",
      label: "Tipe Bahan Bakar",
      value: powertrainLabel(powertrain),
      icon: powertrain === Powertrain.LISTRIK ? "zap" : "fuel"
    },
    { key: "transmission", label: "Transmisi", value: transmissionLabel(transmission), icon: "settings" },
    ...(typeof mileageKm === "number"
      ? [{ key: "mileage", label: "Kilometer", value: `${mileageKm.toLocaleString("id-ID")} km`, icon: "gauge" as const }]
      : []),
    ...(typeof passengerCount === "number"
      ? [{ key: "passengers", label: "Penumpang", value: `${passengerCount} seat`, icon: "users" as const }]
      : []),
    ...(typeof engineCapacityCc === "number"
      ? [{ key: "cc", label: "Kapasitas", value: `${engineCapacityCc.toLocaleString("id-ID")} cc`, icon: "gaugeCircle" as const }]
      : [])
    ],
    [vehicleCondition, year, color, powertrain, transmission, mileageKm, passengerCount, engineCapacityCc]
  );

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const update = () => {
      const maxLeft = el.scrollWidth - el.clientWidth;
      setCanLeft(el.scrollLeft > 2);
      setCanRight(maxLeft - el.scrollLeft > 2);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [items.length]);

  const scrollByCards = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 380, behavior: "smooth" });
  };

  return (
    <div className="relative min-w-0">
      <div
        ref={scrollerRef}
        data-allow-x-scroll
        className="flex w-full min-w-0 gap-2 overflow-x-auto overscroll-x-contain touch-pan-x pb-1 scroll-smooth snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <div
            key={item.key}
            className="snap-start shrink-0 rounded-2xl bg-[var(--m360-bg-soft)] px-3 py-2.5 ring-1 ring-slate-100 min-w-[170px]"
          >
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-white p-1.5 ring-1 ring-slate-200">
                <Icon name={item.icon} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{item.label}</p>
                <p className="mt-0.5 truncate text-[13px] font-semibold text-slate-900">{item.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center lg:hidden">
        <button
          type="button"
          onClick={() => scrollByCards(-1)}
          className={cn(
            "pointer-events-auto ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-slate-200 transition",
            canLeft ? "opacity-100" : "opacity-0"
          )}
          aria-label="Geser spesifikasi ke kiri"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M15 18l-6-6 6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center justify-end lg:hidden">
        <button
          type="button"
          onClick={() => scrollByCards(1)}
          className={cn(
            "pointer-events-auto mr-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-slate-200 transition",
            canRight ? "opacity-100" : "opacity-0"
          )}
          aria-label="Geser spesifikasi ke kanan"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 hidden items-center lg:flex">
        <button
          type="button"
          onClick={() => scrollByCards(-1)}
          className={cn(
            "pointer-events-auto ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-slate-200 transition",
            canLeft ? "opacity-100" : "opacity-0"
          )}
          aria-label="Geser spesifikasi ke kiri"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M15 18l-6-6 6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-0 hidden items-center justify-end lg:flex">
        <button
          type="button"
          onClick={() => scrollByCards(1)}
          className={cn(
            "pointer-events-auto mr-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-slate-200 transition",
            canRight ? "opacity-100" : "opacity-0"
          )}
          aria-label="Geser spesifikasi ke kanan"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
