"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "../ui/button";

type GroupBy = "day" | "week" | "month" | "year";

const OPTIONS: Array<{ label: string; value: GroupBy }> = [
  { label: "Harian", value: "day" },
  { label: "Mingguan", value: "week" },
  { label: "Bulanan", value: "month" },
  { label: "Tahunan", value: "year" }
];

export default function ExportDropdown({
  from,
  to
}: {
  from?: string | null;
  to?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const qsBase = useMemo(() => {
    const qs = new URLSearchParams();
    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) qs.set("from", from);
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) qs.set("to", to);
    return qs;
  }, [from, to]);

  const hrefFor = (groupBy: GroupBy) => {
    const qs = new URLSearchParams(qsBase);
    qs.set("groupBy", groupBy);
    const s = qs.toString();
    return `/api/leads/export${s ? `?${s}` : ""}`;
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const root = rootRef.current;
      if (!root) return;
      if (e.target instanceof Node && !root.contains(e.target)) setOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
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
    <div ref={rootRef} className="relative inline-flex">
      <Button
        type="button"
        variant="primary"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Export Lead"
        className="bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500/40"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
            setTimeout(() => itemRefs.current[0]?.focus(), 0);
          }
        }}
      >
        Export Lead
      </Button>

      {open && (
        <div
          role="menu"
          aria-label="Export options"
          className="absolute right-0 top-full z-20 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
        >
          {OPTIONS.map((opt, idx) => (
            <a
              key={opt.value}
              href={hrefFor(opt.value)}
              role="menuitem"
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              onClick={() => setOpen(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setOpen(false);
                  return;
                }
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  itemRefs.current[(idx + 1) % OPTIONS.length]?.focus();
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  itemRefs.current[(idx - 1 + OPTIONS.length) % OPTIONS.length]?.focus();
                }
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--m360-primary)]"
            >
              <span>{opt.label}</span>
              {opt.value === "day" ? <span className="text-[11px] text-slate-500">Default</span> : null}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
