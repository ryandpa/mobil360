"use client";

import { useMemo, useState } from "react";
import { cn } from "../../lib/utils";
import CarImageModal from "./car-image-modal";

type GalleryImage = { url: string; caption?: string | null };

export default function CarImageGrid({
  images,
  alt
}: {
  images: GalleryImage[];
  alt: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeImages = useMemo(() => images.filter((img) => Boolean(img?.url)), [images]);
  const clampedIndex = useMemo(() => {
    if (!safeImages.length) return 0;
    return Math.min(Math.max(activeIndex, 0), safeImages.length - 1);
  }, [activeIndex, safeImages.length]);
  const visible = safeImages.slice(0, 5);
  const extraCount = Math.max(0, safeImages.length - visible.length);

  if (!visible.length) {
    return (
      <div className="overflow-hidden rounded-3xl bg-slate-200/70 ring-1 ring-slate-100">
        <div className="aspect-video" />
      </div>
    );
  }

  const openAt = (index: number) => {
    setActiveIndex(index);
    setOpen(true);
  };

      return (
      <>
      {/* Mobile: slider */}
      <div className="w-full min-w-0 space-y-2 lg:hidden">
        <button
          type="button"
          onClick={() => openAt(clampedIndex)}
          className="group relative w-full overflow-hidden rounded-3xl bg-slate-200/70 ring-1 ring-slate-100 aspect-video"
          aria-label="Buka galeri foto"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={safeImages[clampedIndex]?.url}
            alt={alt}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>

        <div
          data-allow-x-scroll
          className="flex w-full min-w-0 gap-2 overflow-x-auto overscroll-x-contain touch-pan-x pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {safeImages.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "shrink-0 overflow-hidden rounded-2xl ring-2 transition",
                idx === clampedIndex ? "ring-[var(--m360-primary)]" : "ring-transparent hover:ring-slate-200"
              )}
              aria-label={`Pilih foto ${idx + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-16 w-16 object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Desktop: grid */}
      <div className="hidden grid-cols-2 gap-2 lg:grid lg:grid-cols-[2fr_1fr_1fr] lg:grid-rows-2">
        {visible.map((img, idx) => {
          const isMain = idx === 0;
          const isLastVisible = idx === visible.length - 1;
          const showMoreOverlay = extraCount > 0 && isLastVisible;

          return (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => openAt(idx)}
              className={cn(
                "group relative overflow-hidden rounded-3xl bg-slate-200/70 ring-1 ring-slate-100",
                isMain ? "col-span-2 aspect-video lg:col-span-1 lg:row-span-2" : "aspect-video"
              )}
              aria-label={isMain ? "Buka foto utama" : `Buka foto ${idx + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={alt}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />

              {showMoreOverlay ? (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55">
                  <p className="text-lg font-bold text-white">+{extraCount}</p>
                </div>
              ) : null}
            </button>
          );
        })}
      </div>

      <CarImageModal
        images={safeImages}
        open={open}
        activeIndex={activeIndex}
        onSelect={setActiveIndex}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
