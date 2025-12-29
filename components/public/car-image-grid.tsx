"use client";

import { useMemo, useRef, useState } from "react";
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
  const didSwipeRef = useRef(false);
  const swipeRef = useRef<{ startX: number; startY: number; dx: number; dy: number; active: boolean } | null>(null);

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

  const canPrev = clampedIndex > 0;
  const canNext = clampedIndex < safeImages.length - 1;
  const prev = () => {
    if (!canPrev) return;
    setActiveIndex((i) => Math.max(0, i - 1));
  };
  const next = () => {
    if (!canNext) return;
    setActiveIndex((i) => Math.min(safeImages.length - 1, i + 1));
  };

  return (
    <>
      {/* Mobile: slider */}
      <div className="w-full min-w-0 space-y-2 lg:hidden">
        <div className="relative w-full overflow-hidden rounded-xl bg-slate-200/70 ring-1 ring-slate-100 aspect-video">
          <button
            type="button"
            onClick={(e) => {
              if (didSwipeRef.current) {
                didSwipeRef.current = false;
                e.preventDefault();
                return;
              }
              openAt(clampedIndex);
            }}
            className="group absolute inset-0 h-full w-full touch-pan-y"
            aria-label="Buka galeri foto"
            onPointerDown={(e) => {
              if (e.pointerType !== "touch") return;
              didSwipeRef.current = false;
              swipeRef.current = { startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, active: true };
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "touch") return;
              if (!swipeRef.current?.active) return;
              swipeRef.current.dx = e.clientX - swipeRef.current.startX;
              swipeRef.current.dy = e.clientY - swipeRef.current.startY;
              const dx = Math.abs(swipeRef.current.dx);
              const dy = Math.abs(swipeRef.current.dy);
              if (dx > 12 && dx > dy * 1.2) e.preventDefault();
            }}
            onPointerUp={() => {
              const state = swipeRef.current;
              swipeRef.current = null;
              if (!state) return;
              const dx = state.dx;
              const dy = Math.abs(state.dy);
              if (Math.abs(dx) < 40 || Math.abs(dx) < dy * 1.2) return;
              didSwipeRef.current = true;
              if (dx < 0) next();
              else prev();
            }}
            onPointerCancel={() => {
              swipeRef.current = null;
            }}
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

          {safeImages.length > 1 ? (
            <>
              <button
                type="button"
                onClick={prev}
                disabled={!canPrev}
                aria-label="Foto sebelumnya"
                className={cn(
                  "absolute left-2 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/55",
                  canPrev ? "" : "opacity-40"
                )}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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
              <button
                type="button"
                onClick={next}
                disabled={!canNext}
                aria-label="Foto berikutnya"
                className={cn(
                  "absolute right-2 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/55",
                  canNext ? "" : "opacity-40"
                )}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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
            </>
          ) : null}
        </div>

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
