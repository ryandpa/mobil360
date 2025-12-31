"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    // eslint-disable-next-line no-console
    console.error("[app/error]", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="min-h-screen bg-white text-slate-900">
        {/* Verification checklist (P3.3.30):
            1) Cold load /sales/<slug>: shell appears, no crash, listing fills later.
            2) Cold load /dashboard: shell appears, no crash, data fills later.
            3) Force API failure: friendly error + Retry works (no "An error occurred").
        */}
        <div className="mx-auto max-w-xl px-4 py-16">
          <h1 className="text-2xl font-bold">Terjadi kesalahan</h1>
          <p className="mt-2 text-sm text-slate-600">Silakan coba lagi. Jika masih terjadi, refresh halaman.</p>
          <div className="mt-6 flex gap-2">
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
      </body>
    </html>
  );
}

