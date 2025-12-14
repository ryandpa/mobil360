"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dashboardNav } from "../../lib/constants";
import { cn } from "../../lib/utils";

export default function Sidebar({ role }: { role?: string | null }) {
  const pathname = usePathname();

  const filteredNav = dashboardNav.filter((item) => {
    if (item.adminOnly && role !== "admin") return false;
    return true;
  });

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {/* MOBILE NAV: tampil di HP, hilang di lg+ */}
      <nav className="w-full border-b border-slate-200 bg-white/95 px-4 py-2 text-xs lg:hidden">
        <div className="flex gap-2 overflow-x-auto">
          {filteredNav.map((item) => (
            <Link
              key={item.href}
              href={item.href as any}
              className={cn(
                "shrink-0 inline-flex items-center rounded-full px-3 py-1.5 font-medium transition",
                isActive(item.href)
                  ? "bg-[var(--m360-primary)] text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* DESKTOP SIDEBAR: persis seperti versi lama */}
      <aside className="hidden w-64 flex-shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="px-4 py-6">
          <div className="mb-6">
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-xl font-semibold text-slate-900">
              <img src="/img/logo-redblue.png" alt="Mobil360" className="h-6 w-auto" />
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
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                    active
                      ? "bg-[var(--m360-bg-soft)] text-[var(--m360-primary)]"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <span className="text-base">•</span>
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
