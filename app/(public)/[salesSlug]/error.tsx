"use client";

import { useEffect } from "react";

export default function SalesRouteError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    // eslint-disable-next-line no-console
    console.error("[salesSlug/error]", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)]">
      <div className="container py-12">
        <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-100">
          <p className="text-sm font-semibold text-slate-900">Terjadi kesalahan</p>
          <p className="mt-1 text-sm text-slate-600">Silakan coba lagi. Halaman tidak berubah, hanya memuat ulang data.</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-xl bg-[var(--m360-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--m360-magenta-glow)]"
            >
              Coba lagi
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

