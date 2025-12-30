"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { prefetchJson } from "./data-cache";

function runWhenIdle(cb: () => void) {
  const w = window as any;
  if (typeof w.requestIdleCallback === "function") {
    return w.requestIdleCallback(cb, { timeout: 1500 });
  }
  return window.setTimeout(cb, 250);
}

export default function DashboardPrefetch({ role }: { role?: string | null }) {
  const router = useRouter();

  useEffect(() => {
    runWhenIdle(() => {
      const routes = [
        "/dashboard",
        "/dashboard/cars",
        "/dashboard/leads",
        "/dashboard/whatsapp-clicks",
        "/dashboard/promos",
        "/dashboard/testimonials",
        "/dashboard/profile"
      ];
      if (role === "admin") routes.push("/dashboard/sales", "/dashboard/admin/sales-unpaid");
      for (const r of routes) router.prefetch(r);
    });
  }, [router, role]);

  useEffect(() => {
    runWhenIdle(() => {
      void prefetchJson("dash:stats", "/api/dashboard/stats");
      void prefetchJson("dash:cars:list", "/api/cars");
      void prefetchJson("dash:leads:list", "/api/leads");
      void prefetchJson("dash:wa-stats:all:all", "/api/leads/whatsapp-stats?waEntrypoint=all&waCarId=all");
      void prefetchJson("dash:promos:list", "/api/promos");
      void prefetchJson("dash:testimonials:list", "/api/testimonials");
      if (role === "admin") void prefetchJson("dash:sales:list", "/api/sales");
    });
  }, [role]);

  return null;
}
