"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

type NavPerfState = { href: string; startedAt: number };

function getState(): NavPerfState | null {
  const w = window as any;
  const s = w.__dashNavPerf as NavPerfState | undefined;
  if (!s) return null;
  if (typeof s.startedAt !== "number") return null;
  if (typeof s.href !== "string") return null;
  return s;
}

export default function DashboardClientPerf() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEBUG_DASH_PERF !== "1") return;
    const state = getState();
    if (!state) return;
    if (state.href !== pathname) return;
    const ms = performance.now() - state.startedAt;
    // eslint-disable-next-line no-console
    console.log("[dash-perf] route transition", { href: pathname, ms: Math.round(ms) });
    (window as any).__dashNavPerf = null;
  }, [pathname]);

  return null;
}

