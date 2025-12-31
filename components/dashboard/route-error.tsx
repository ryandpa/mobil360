"use client";

import { useEffect } from "react";
import Card from "../ui/card";

export default function DashboardRouteErrorCard({
  title = "Terjadi kesalahan",
  error,
  reset
}: {
  title?: string;
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEBUG_DASH_PERF !== "1") return;
    // eslint-disable-next-line no-console
    console.error("[dash-error]", { title, error });
  }, [error, title]);

  return (
    <Card className="p-4">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">Silakan coba lagi. Jika masih terjadi, refresh halaman.</p>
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
    </Card>
  );
}

