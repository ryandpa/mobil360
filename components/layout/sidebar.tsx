"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { dashboardNav } from "../../lib/constants";
import { cn } from "../../lib/utils";
import { prefetchJson } from "../dashboard/data-cache";

function NavIcon({ name }: { name?: string }) {
  const className = "h-4 w-4 text-slate-500 group-hover:text-slate-700";
  switch (name) {
    case "gauge":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 14a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 13l3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 19h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "car":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 13l2-6h14l2 6v6H3v-6z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill="currentColor" />
        </svg>
      );
    case "sparkle":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 2l1.5 5L19 9l-5.5 2L12 16l-1.5-5L5 9l5.5-2L12 2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case "quote":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 11h4v8H5v-6c0-3 1-6 5-8v3c-2 1-3 2-3 3zM17 11h4v8h-6v-6c0-3 1-6 5-8v3c-2 1-3 2-3 3z" fill="currentColor" />
        </svg>
      );
    case "inbox":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 4h16v12H4V4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M4 16l4 4h8l4-4" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 12h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "users":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M16 11a3 3 0 1 0-6 0 3 3 0 0 0 6 0z" stroke="currentColor" strokeWidth="2" />
          <path d="M4 20a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "clock":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" stroke="currentColor" strokeWidth="2" />
          <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "user":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" stroke="currentColor" strokeWidth="2" />
          <path d="M4 20a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return <span className="inline-block h-4 w-4 rounded bg-slate-200" aria-hidden="true" />;
  }
}

export default function Sidebar({ role }: { role?: string | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const filteredNav = dashboardNav.filter((item) => {
    if (item.adminOnly && role !== "admin") return false;
    return true;
  });

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const prefetchForHref = (href: string) => {
    router.prefetch(href);
    if (href === "/dashboard") void prefetchJson("dash:stats", "/api/dashboard/stats");
    if (href === "/dashboard/cars") void prefetchJson("dash:cars:list", "/api/cars");
    if (href === "/dashboard/leads") void prefetchJson("dash:leads:list", "/api/leads");
    if (href === "/dashboard/whatsapp-clicks") void prefetchJson("dash:wa-stats:all:all", "/api/leads/whatsapp-stats?waEntrypoint=all&waCarId=all");
    if (href === "/dashboard/promos") void prefetchJson("dash:promos:list", "/api/promos");
    if (href === "/dashboard/testimonials") void prefetchJson("dash:testimonials:list", "/api/testimonials");
    if (href === "/dashboard/profile") void prefetchJson("dash:me", "/api/me");
    if (href === "/dashboard/sales") void prefetchJson("dash:sales:list", "/api/sales");
  };

  const markNavStart = (href: string) => {
    if (process.env.NEXT_PUBLIC_DEBUG_DASH_PERF !== "1") return;
    (window as any).__dashNavPerf = { href, startedAt: performance.now() };
  };

  return (
    <>
      {/* MOBILE NAV: tampil di HP, hilang di lg+ */}
      <nav className="sticky top-[56px] z-20 w-full border-b border-slate-200 bg-white/95 px-4 py-2 text-xs backdrop-blur lg:hidden">
        <div className="flex gap-2 overflow-x-auto">
          {filteredNav.map((item) => (
            <Link
              key={item.href}
              href={item.href as any}
              onMouseEnter={() => prefetchForHref(item.href)}
              onTouchStart={() => prefetchForHref(item.href)}
              onClick={() => markNavStart(item.href)}
              className={cn(
                "shrink-0 inline-flex items-center rounded-full px-3 py-1.5 font-medium transition",
                isActive(item.href)
                  ? "bg-[var(--m360-primary)] text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              )}
            >
              <span className="mr-2">
                <NavIcon name={item.icon} />
              </span>
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* DESKTOP SIDEBAR: persis seperti versi lama */}
      <aside className="hidden w-64 flex-shrink-0 border-r border-slate-200 bg-white lg:block lg:sticky lg:top-0 lg:h-[calc(100vh-56px)] lg:overflow-y-hidden">
        <div className="px-4 py-6">
          <div className="mb-6">
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-xl font-semibold text-slate-900">
              <img src="/img/logo-gradation-mobilhub.png" alt="MobilHub" className="h-6 w-auto" />
            </Link>
            <p className="text-sm text-slate-500">Dashboard sales</p>
          </div>
          <nav className="space-y-1">
            {filteredNav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href as any}
                  onMouseEnter={() => prefetchForHref(item.href)}
                  onTouchStart={() => prefetchForHref(item.href)}
                  onClick={() => markNavStart(item.href)}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                    active
                      ? "bg-[var(--m360-bg-soft)] text-[var(--m360-primary)]"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <NavIcon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
