"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { cn } from "../../lib/utils";
import { toSupabaseThumbUrl } from "../../lib/supabase-image";

const CarImageModal = dynamic(() => import("./car-image-modal"), { ssr: false });

type GalleryImage = { url: string; caption?: string | null };

export default function CarImageGrid({
  images,
  alt
}: {
  images: GalleryImage[];
  alt: string;
}) {
  const TINY_BLUR =
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iOSIgdmlld0JveD0iMCAwIDE2IDkiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjkiIGZpbGw9IiNlMmU4ZjAiLz48L3N2Zz4=";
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
          <Image
            src={toSupabaseThumbUrl(safeImages[clampedIndex].url, 1200) || safeImages[clampedIndex].url}
            alt={alt}
            fill
            sizes="(max-width: 1024px) 100vw, 720px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            priority={clampedIndex === 0}
            fetchPriority={clampedIndex === 0 ? "high" : "low"}
            loading={clampedIndex === 0 ? "eager" : "lazy"}
            placeholder="blur"
            blurDataURL={TINY_BLUR}
            unoptimized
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
              <Image
                src={toSupabaseThumbUrl(img.url, 160) || img.url}
                alt=""
                width={64}
                height={64}
                className="h-16 w-16 object-cover"
                loading="lazy"
                fetchPriority="low"
                placeholder="blur"
                blurDataURL={TINY_BLUR}
                unoptimized
              />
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
          <Image
            src={toSupabaseThumbUrl(visible[0].url, 1600) || visible[0].url}
            alt={alt}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            priority
            fetchPriority="high"
            placeholder="blur"
            blurDataURL={TINY_BLUR}
            unoptimized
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
                  <Image
                    src={toSupabaseThumbUrl(thumb.url, 800) || thumb.url}
                    alt={alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    loading="lazy"
                    fetchPriority="low"
                    placeholder="blur"
                    blurDataURL={TINY_BLUR}
                    unoptimized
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

      {open ? (
        <CarImageModal
          images={safeImages}
          open={open}
          activeIndex={activeIndex}
          onSelect={setActiveIndex}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
