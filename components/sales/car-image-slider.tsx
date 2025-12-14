"use client";

import Image from "next/image";
import { useState } from "react";

type SliderImage = { url: string };

interface Props {
  images: SliderImage[];
  alt: string;
}

export function CarImageSlider({ images, alt }: Props) {
  const sliderImages = images?.length ? images : [];
  const [index, setIndex] = useState(0);

  if (!sliderImages.length) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100" aria-label={alt}>
        <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">Foto menyusul</div>
      </div>
    );
  }

  const current = sliderImages[index];
  const prev = () => setIndex((i) => (i === 0 ? sliderImages.length - 1 : i - 1));
  const next = () => setIndex((i) => (i === sliderImages.length - 1 ? 0 : i + 1));

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-100">
        <Image
          src={current.url}
          alt={alt}
          fill
          sizes="(min-width: 1024px) 720px, 100vw"
          className="object-cover"
          priority={index === 0}
          quality={85}
          unoptimized
        />
        {sliderImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-2 py-1 text-sm text-white"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-2 py-1 text-sm text-white"
            >
              ›
            </button>
          </>
        )}
      </div>
      {sliderImages.length > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sliderImages.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 w-2 rounded-full ${i === index ? "bg-[var(--m360-primary)]" : "bg-slate-300"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
