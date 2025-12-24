"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

type SliderImage = { url: string };

interface Props {
  images: SliderImage[];
  alt: string;
  priority?: boolean;
  sizes?: string;
  thumbWidth?: number;
}

function toSupabaseThumbUrl(rawUrl: string, width: number) {
  if (!width) return rawUrl;
  try {
    const u = new URL(rawUrl);
    const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (supabaseBase) {
      try {
        const base = new URL(supabaseBase);
        if (u.hostname !== base.hostname) return rawUrl;
      } catch {
        // ignore invalid env
      }
    }

    if (u.pathname.includes("/storage/v1/object/public/")) {
      u.pathname = u.pathname.replace("/storage/v1/object/public/", "/storage/v1/render/image/public/");
    } else if (!u.pathname.includes("/storage/v1/render/image/public/")) {
      return rawUrl;
    }

    u.searchParams.set("width", String(width));
    u.searchParams.set("quality", "60");
    u.searchParams.set("format", "webp");
    return u.toString();
  } catch {
    return rawUrl;
  }
}

export function CarImageSlider({ images, alt, priority = false, sizes, thumbWidth }: Props) {
  const sliderImages = images?.length ? images : [];
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [thumbFailed, setThumbFailed] = useState<Record<string, true>>({});

  if (!sliderImages.length) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100" aria-label={alt}>
        <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">Foto menyusul</div>
      </div>
    );
  }

  const slideCount = sliderImages.length;

  const slideSrcs = useMemo(() => {
    return sliderImages.map((img) => {
      const useThumb = Boolean(thumbWidth) && !thumbFailed[img.url];
      return useThumb && thumbWidth ? toSupabaseThumbUrl(img.url, thumbWidth) : img.url;
    });
  }, [sliderImages, thumbWidth, thumbFailed]);

  const scrollToIndex = (nextIndex: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(nextIndex, slideCount - 1));
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    setIndex(clamped);
  };

  const prev = () => scrollToIndex(index - 1);
  const next = () => scrollToIndex(index + 1);

  useEffect(() => {
    if (index > slideCount - 1) setIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideCount]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const width = el.clientWidth || 1;
        const nextIdx = Math.round(el.scrollLeft / width);
        if (nextIdx !== index) setIndex(nextIdx);
      });
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll as any);
    };
  }, [index]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <div
          ref={scrollerRef}
          className="relative flex aspect-video w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-2xl bg-slate-100 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {sliderImages.map((img, i) => (
            <div key={`${img.url}-${i}`} className="relative h-full w-full flex-shrink-0 snap-center">
              <Image
                src={slideSrcs[i]}
                alt={alt}
                fill
                sizes={sizes ?? "(min-width: 1024px) 720px, 100vw"}
                className="object-cover"
                priority={priority && i === 0}
                unoptimized
                onError={() => {
                  if (!thumbWidth) return;
                  setThumbFailed((prev) => (prev[img.url] ? prev : { ...prev, [img.url]: true }));
                }}
              />
            </div>
          ))}
        </div>

        {slideCount > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Sebelumnya"
              className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur transition hover:bg-black/55 sm:inline-flex"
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
              aria-label="Berikutnya"
              className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur transition hover:bg-black/55 sm:inline-flex"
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
        )}
      </div>

      {slideCount > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sliderImages.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => scrollToIndex(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 w-2 rounded-full transition ${i === index ? "bg-[var(--m360-primary)]" : "bg-slate-300"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

