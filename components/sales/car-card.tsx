"use client";

import { useState } from "react";
import { formatCurrencyIDR } from "../../lib/utils";
import { toSlug } from "../../lib/slug";
import { CarImageSlider } from "./car-image-slider";

export type CarImageItem = { id?: number; url: string; order: number };
export type CarWithImages = {
  id: number;
  name: string;
  brand: string;
  model: string;
  year: number;
  priceOtr: number;
  transmission: string;
  color?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  isAvailable: boolean;
  images: CarImageItem[];
  sales?: {
    slug: string;
    city: string | null;
  } | null;
};

export interface CarCardProps {
  car: CarWithImages;
  showBrandLinks?: boolean;
}

export default function CarCard({ car, showBrandLinks = true }: CarCardProps) {
  const rawImages = [
    ...(car.imageUrl ? [{ url: car.imageUrl }] : []),
    ...(car.images?.map((img) => ({ url: img.url })) ?? [])
  ];
  const sliderImages = rawImages.filter(
    (img, index, self) => self.findIndex((x) => x.url === img.url) === index
  );
  const carSlug = toSlug(`${car.brand} ${car.model} ${car.year} ${car.sales?.city ?? ""}`);
  const detailHref = `/car/${car.id}-${carSlug}`;

  return (
    <div className="card space-y-3">
      <a href={detailHref} className="block space-y-2 px-1 py-1">
        <CarImageSlider images={sliderImages} alt={`${car.brand} ${car.model} ${car.year}`} />
        <CarTitle car={car} />
      </a>
      <CarInfo car={car} showBrandLinks={showBrandLinks} />
    </div>
  );
}

function CarInfo({ car, showBrandLinks }: { car: CarWithImages; showBrandLinks: boolean }) {
  return (
    <div className="space-y-1 px-4 py-3">
      <p className="text-lg font-semibold text-slate-900">{car.name}</p>
      <p className="text-xs uppercase tracking-wide text-slate-500">
        {car.brand} | {car.model} | {car.year}
      </p>
      <p className="font-semibold text-blue-700">{formatCurrencyIDR(car.priceOtr)} (harga cash)</p>
      <p className="text-xs text-slate-600">Transmisi: {car.transmission}</p>
      {car.color && <p className="text-xs text-slate-600">Warna: {car.color}</p>}
      {car.description && <p className="text-sm text-slate-700 line-clamp-2">{car.description}</p>}
      <p className="text-xs text-emerald-700">{car.isAvailable ? "Tersedia" : "Tidak tersedia"}</p>
      {showBrandLinks && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          {car.brand && (
            <a href={`/brand/${toSlug(car.brand)}`} className="hover:underline">
              Lihat mobil {car.brand} lainnya
            </a>
          )}
          {car.brand && car.sales?.city && <span className="text-slate-400">•</span>}
          {car.sales?.city && (
            <a href={`/area/${toSlug(car.sales.city)}`} className="hover:underline">
              Lihat mobil di {car.sales.city}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function CarTitle({ car }: { car: CarWithImages }) {
  return (
    <div className="space-y-0.5 px-4 py-3">
      <p className="text-sm font-semibold text-slate-900">
        {car.brand} {car.model} {car.year}
      </p>
      <p className="text-xs text-slate-600">{car.name}</p>
    </div>
  );
}
