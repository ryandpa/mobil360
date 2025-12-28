type TrackWhatsAppClickArgs = {
  salesId: number;
  carId?: number | string | null;
  entrypoint: string;
  waUrl: string;
};

export function trackWhatsAppClick({ salesId, carId, entrypoint, waUrl }: TrackWhatsAppClickArgs) {
  if (typeof window === "undefined") return false;

  try {
    const pagePath = `${window.location.pathname}${window.location.search}`;
    const payload = {
      salesId: String(salesId),
      carId: carId == null ? null : String(carId),
      entrypoint,
      pagePath,
      waUrl
    };

    const body = JSON.stringify(payload);
    const canBeacon = typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function";
    if (canBeacon) {
      const ok = navigator.sendBeacon("/api/leads/wa-click", new Blob([body], { type: "application/json" }));
      if (!ok) {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 300);
        fetch("/api/leads/wa-click", {
          method: "POST",
          keepalive: true,
          credentials: "include",
          headers: { "content-type": "application/json" },
          body,
          signal: controller.signal
        }).catch(() => null);
      }
    } else {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 300);
      fetch("/api/leads/wa-click", {
        method: "POST",
        keepalive: true,
        credentials: "include",
        headers: { "content-type": "application/json" },
        body,
        signal: controller.signal
      }).catch(() => null);
    }
  } catch {
    // Do not block navigation.
  }

  try {
    const opened = window.open(waUrl, "_blank", "noopener,noreferrer");
    return Boolean(opened);
  } catch {
    // Do not block navigation.
  }

  return false;
}
