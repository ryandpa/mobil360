"use client";

import { useEffect } from "react";

function hasAllowedScrollAncestor(el: Element | null) {
  let current: Element | null = el;
  while (current) {
    if (current instanceof HTMLElement && current.dataset.allowXScroll !== undefined) return true;
    current = current.parentElement;
  }
  return false;
}

export default function OverflowCheck() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    if (typeof window === "undefined") return;
    if (window.innerWidth >= 1024) return;

    const root = document.documentElement;
    const viewportWidth = root.clientWidth;

    if (root.scrollWidth <= viewportWidth + 1) return;

    const offenders: Array<{ tag: string; className: string; scrollWidth: number; clientWidth: number }> = [];
    const all = Array.from(document.querySelectorAll("body *"));
    for (const el of all) {
      if (!(el instanceof HTMLElement)) continue;
      if (hasAllowedScrollAncestor(el)) continue;
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
        offenders.push({
          tag: el.tagName.toLowerCase(),
          className: el.className || "",
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth
        });
      }
    }

    if (offenders.length) {
      // eslint-disable-next-line no-console
      console.warn("[m360][overflow-check] Horizontal overflow detected:", offenders.slice(0, 25));
    }
  }, []);

  return null;
}

