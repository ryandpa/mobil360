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
      <div className="overflow-hidden rounded-xl bg-slate-200/70 ring-1 ring-slate-100">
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
          className="group relative w-full overflow-hidden rounded-xl bg-slate-200/70 ring-1 ring-slate-100 aspect-video"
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
                "shrink-0 overflow-hidden rounded-lg ring-2 transition",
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

      {/* Desktop: all tiles enforced landscape (16:9) */}
      <div className="hidden flex-col gap-3 lg:flex lg:flex-row lg:items-stretch">
        <button
          type="button"
          onClick={() => openAt(0)}
          className="relative w-full overflow-hidden rounded-xl lg:rounded-lg bg-slate-200/70 ring-1 ring-slate-100 aspect-video lg:flex-1"
          aria-label="Buka foto utama"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={visible[0]?.url}
            alt={alt}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>

        <div className="w-full h-full lg:flex-1">
          <div className="grid grid-cols-2 gap-3 h-full">
            {visible.slice(1, 5).map((thumb, idx) => {
              const visibleIndex = idx + 1;
              const isLastVisible = visibleIndex === visible.length - 1;
              const showMoreOverlay = extraCount > 0 && isLastVisible;

              return (
                <button
                  key={`${thumb.url}-${visibleIndex}`}
                  type="button"
                  onClick={() => openAt(visibleIndex)}
                  className="relative w-full overflow-hidden rounded-xl lg:rounded-lg bg-slate-200/70 ring-1 ring-slate-100 aspect-video"
                  aria-label={`Buka foto ${visibleIndex + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumb.url}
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
        </div>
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
