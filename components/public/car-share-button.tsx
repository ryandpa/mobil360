"use client";

import { useEffect, useState } from "react";
import Button from "../ui/button";

export default function CarShareButton({ title, url }: { title: string; url?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const [shareUrl, setShareUrl] = useState(url || "");

  useEffect(() => {
    if (!url && typeof window !== "undefined") {
      setShareUrl(window.location.href);
    }
  }, [url]);

  useEffect(() => {
    if (status === "idle") return;
    const t = setTimeout(() => setStatus("idle"), 2200);
    return () => clearTimeout(t);
  }, [status]);

  const onShare = async () => {
    if (!shareUrl) return;
    try {
      if (typeof navigator !== "undefined" && "share" in navigator && typeof navigator.share === "function") {
        try {
          await navigator.share({ title, url: shareUrl });
          return;
        } catch (e: any) {
          if (e?.name === "AbortError") return;
        }
      }

      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setStatus("copied");
        return;
      }

      window.prompt("Copy link:", shareUrl);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="relative">
      <Button type="button" variant="secondary" onClick={onShare} className="gap-2 rounded-xl px-3 py-2">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="opacity-80">
          <path
            fill="currentColor"
            d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7a2.53 2.53 0 0 0 0-1.39l7.02-4.11A2.99 2.99 0 1 0 14 5a3 3 0 0 0 .05.52L7.03 9.63a3 3 0 1 0 0 4.74l7.02 4.11c-.03.17-.05.34-.05.52a3 3 0 1 0 3-2.92Z"
          />
        </svg>
        Bagikan
      </Button>

      {status !== "idle" ? (
        <div className="pointer-events-none absolute right-0 top-full mt-2 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow">
          {status === "copied" ? "Link copied" : "Gagal membagikan"}
        </div>
      ) : null}
    </div>
  );
}

