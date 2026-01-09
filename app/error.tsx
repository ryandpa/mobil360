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
    <div className="flex min-h-[50vh] flex-col items-center justify-center p-4">
      {/* Verification checklist (P3.3.30):
            1) Cold load /sales/<slug>: shell appears, no crash, listing fills later.
            2) Cold load /dashboard: shell appears, no crash, data fills later.
            3) Force API failure: friendly error + Retry works (no "An error occurred").
        */}
      <div className="mx-auto max-w-xl px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Terjadi kesalahan</h1>
        <p className="mt-2 text-sm text-slate-600">
          Silakan coba lagi. Jika masih terjadi, refresh halaman atau hubungi admin.
        </p>
        {process.env.NODE_ENV !== "production" && (
          <div className="mt-4 max-w-lg overflow-auto rounded bg-red-50 p-4 text-left text-xs text-red-900">
            <p className="font-semibold">{error.name}</p>
            <pre className="mt-1 whitespace-pre-wrap">{error.message}</pre>
          </div>
        )}
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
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
  );
}

