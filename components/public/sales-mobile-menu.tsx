"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { cn } from "../../lib/utils";

type Item = { href: string; label: string };

export default function SalesMobileMenu({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const menuItems = useMemo(() => items.filter((i) => i.href && i.label), [items]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Tutup menu" : "Buka menu"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        )}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {open ? (
            <path
              d="M6 6l12 12M18 6 6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setOpen(false)}
          />

          <div
            id={panelId}
            role="dialog"
            aria-modal="true"
            className="absolute inset-x-0 top-0 border-b border-white/10 bg-[var(--m360-dark-purple)]/95 px-4 py-4 text-white backdrop-blur"
          >
            <div className="mx-auto flex max-w-7xl items-center justify-between">
              <span className="text-sm font-semibold">Menu</span>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-white/80 hover:text-white"
                onClick={() => setOpen(false)}
              >
                Tutup
              </button>
            </div>

            <div className="mx-auto mt-3 grid max-w-7xl gap-2">
              {menuItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    if (item.href.startsWith("#")) {
                      e.preventDefault();
                      const id = item.href.slice(1);
                      const escaped = (globalThis as any).CSS?.escape
                        ? (globalThis as any).CSS.escape(id)
                        : id.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
                      const candidates = Array.from(document.querySelectorAll<HTMLElement>(`#${escaped}`));
                      const el = candidates.find((c) => c.getClientRects().length > 0) ?? candidates[0] ?? null;
                      el?.scrollIntoView({ behavior: "smooth", block: "start" });
                      window.history.replaceState(null, "", item.href);
                    }
                    setOpen(false);
                  }}
                  className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold !text-white transition hover:bg-white/15 hover:!text-[var(--m360-primary)]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
