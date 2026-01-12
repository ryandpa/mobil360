"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "../../lib/utils";
import { toSupabaseThumbUrl } from "../../lib/supabase-image";

type GalleryImage = { url: string; caption?: string | null };

const passthroughLoader = ({ src }: { src: string }) => src;
const TINY_BLUR =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iOSIgdmlld0JveD0iMCAwIDE2IDkiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjkiIGZpbGw9IiNlMmU4ZjAiLz48L3N2Zz4=";

export default function CarImageModal({
  images,
  open,
  activeIndex,
  onClose,
  onSelect
}: {
  images: GalleryImage[];
  open: boolean;
  activeIndex: number;
  onClose: () => void;
  onSelect: (index: number) => void;
}) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const swipeRef = useRef<{ startX: number; startY: number; dx: number; dy: number; active: boolean } | null>(null);
  const itemsRef = useRef<Map<number, HTMLButtonElement> | null>(null);

  function getMap() {
    if (!itemsRef.current) {
      itemsRef.current = new Map();
    }
    return itemsRef.current;
  }

  const safeIndex = useMemo(() => {
    if (!images.length) return 0;
    return Math.min(Math.max(activeIndex, 0), images.length - 1);
  }, [activeIndex, images.length]);

  const current = images[safeIndex];

  useEffect(() => {
    if (!open) {
      setVisible(false);
      const t = setTimeout(() => setRendered(false), 160);
      return () => clearTimeout(t);
    }
    setRendered(true);
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!rendered) return;
    const map = getMap();
    const node = map.get(safeIndex);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [safeIndex, rendered]);

  useEffect(() => {
    if (!rendered) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [rendered]);

  useEffect(() => {
    if (!rendered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onSelect(Math.max(0, safeIndex - 1));
      if (e.key === "ArrowRight") onSelect(Math.min(images.length - 1, safeIndex + 1));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [images.length, onClose, onSelect, rendered, safeIndex]);

  useEffect(() => {
    if (!rendered) return;
    closeButtonRef.current?.focus();
  }, [rendered]);

  useEffect(() => {
    if (!rendered) return;
    const url = current?.url;
    if (!url) {
      setNaturalSize(null);
      return;
    }
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      if (img.naturalWidth && img.naturalHeight) {
        setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        setNaturalSize(null);
      }
    };
    img.onerror = () => {
      if (cancelled) return;
      setNaturalSize(null);
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [current?.url, rendered]);

  if (!rendered) return null;

  const canPrev = safeIndex > 0;
  const canNext = safeIndex < images.length - 1;
  const prev = () => {
    if (!canPrev) return;
    onSelect(safeIndex - 1);
  };
  const next = () => {
    if (!canNext) return;
    onSelect(safeIndex + 1);
  };

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Tutup galeri"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity",
          visible ? "opacity-100" : "opacity-0"
        )}
      />

      <div
        className={cn(
          "relative mx-auto flex h-full w-full max-w-5xl flex-col px-0 py-4 transition-all sm:px-4",
          visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Galeri foto mobil"
      >
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 ring-1 ring-slate-200 backdrop-blur">
          <p className="text-sm font-semibold text-slate-900">
            Foto {safeIndex + 1} dari {images.length}
          </p>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-200"
          >
            Tutup
          </button>
        </div>

        <div className="relative mt-3 flex-1 overflow-hidden rounded-3xl bg-black/20 ring-1 ring-slate-900/10">
          <div
            className="relative flex h-full w-full items-center justify-center p-0 sm:p-4 touch-pan-y"
            onPointerDown={(e) => {
              swipeRef.current = { startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, active: true };
            }}
            onPointerMove={(e) => {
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
              if (dx < 0) next();
              else prev();
            }}
            onPointerCancel={() => {
              swipeRef.current = null;
            }}
          >
            {current?.url ? (
              <Image
                loader={passthroughLoader}
                unoptimized
                src={current.url}
                alt="Foto mobil"
                width={naturalSize?.width ?? 1600}
                height={naturalSize?.height ?? 900}
                sizes="(min-width: 640px) 80vw, 100vw"
                quality={90}
                className="h-auto w-auto max-h-[72vh] max-w-full object-contain sm:rounded-2xl"
              />
            ) : (
              <div className="w-full max-w-screen aspect-video" />
            )}
          </div>

          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={prev}
                disabled={!canPrev}
                aria-label="Foto sebelumnya"
                className={cn(
                  "absolute left-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/55 lg:inline-flex",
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
                  "absolute right-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/55 lg:inline-flex",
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

        <div className="mt-3 rounded-2xl bg-white/95 p-3 ring-1 ring-slate-200 backdrop-blur">
          {current?.caption ? (
            <p className="mb-3 text-sm text-slate-700">{current.caption}</p>
          ) : null}

          <div
            data-allow-x-scroll
            className="flex w-full min-w-0 gap-2 overflow-x-auto overscroll-x-contain touch-pan-x pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {images.map((img, idx) => (
              <button
                key={`${img.url}-${idx}`}
                ref={(node) => {
                  const map = getMap();
                  if (node) {
                    map.set(idx, node);
                  } else {
                    map.delete(idx);
                  }
                }}
                type="button"
                onClick={() => onSelect(idx)}
                className={cn(
                  "shrink-0 overflow-hidden rounded-xl ring-2 transition",
                  idx === safeIndex ? "ring-[var(--m360-primary)]" : "ring-transparent hover:ring-slate-200"
                )}
                aria-label={`Pilih foto ${idx + 1}`}
              >
                <Image
                  loader={passthroughLoader}
                  unoptimized
                  src={toSupabaseThumbUrl(img.url, 240) || img.url}
                  alt=""
                  width={96}
                  height={64}
                  className="h-16 w-24 object-cover"
                  loading="lazy"
                  fetchPriority="low"
                  placeholder="blur"
                  blurDataURL={TINY_BLUR}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
