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

    fetch("/api/leads/whatsapp-click", {
      method: "POST",
      keepalive: true,
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => null);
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
