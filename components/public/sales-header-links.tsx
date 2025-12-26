"use client";

import { MouseEvent, useCallback } from "react";

type Item = { href: `#${string}`; label: string };

export default function SalesHeaderLinks({
  items,
  className,
  linkClassName
}: {
  items: Item[];
  className?: string;
  linkClassName?: string;
}) {
  const findVisibleAnchor = useCallback((id: string) => {
    const escaped = (globalThis as any).CSS?.escape ? (globalThis as any).CSS.escape(id) : id.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(`#${escaped}`));
    return candidates.find((el) => el.getClientRects().length > 0) ?? candidates[0] ?? null;
  }, []);

  const onClick = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    const href = e.currentTarget.getAttribute("href") || "";
    if (!href.startsWith("#")) return;
    e.preventDefault();
    const id = href.slice(1);
    const el = findVisibleAnchor(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (typeof window !== "undefined") window.history.replaceState(null, "", href);
  }, [findVisibleAnchor]);

  return (
    <nav className={className}>
      {items.map((item) => (
        <a key={item.href} href={item.href} onClick={onClick} className={linkClassName}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
