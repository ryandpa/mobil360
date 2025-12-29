const DEFAULT_QUALITY = 60;

export function toSupabaseThumbUrl(rawUrl: string, width: number, quality = DEFAULT_QUALITY) {
  if (!rawUrl || !width) return rawUrl;
  try {
    if (process.env.NODE_ENV !== "production" && rawUrl.includes("format=webp")) {
      // eslint-disable-next-line no-console
      console.warn("[supabase-image] found format=webp in URL (should be removed)", rawUrl);
    }

    const u = new URL(rawUrl);
    const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (supabaseBase) {
      try {
        const base = new URL(supabaseBase);
        if (u.hostname !== base.hostname) return rawUrl;
      } catch {
        // ignore invalid env
      }
    }

    if (u.pathname.includes("/storage/v1/object/public/")) {
      u.pathname = u.pathname.replace("/storage/v1/object/public/", "/storage/v1/render/image/public/");
    } else if (!u.pathname.includes("/storage/v1/render/image/public/")) {
      return rawUrl;
    }

    u.searchParams.set("width", String(width));
    u.searchParams.set("quality", String(quality));
    u.searchParams.delete("format");

    const preferred = (process.env.NEXT_PUBLIC_SUPABASE_RENDER_FORMAT || "").trim().toLowerCase();
    if (preferred && preferred !== "webp") {
      u.searchParams.set("format", preferred);
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}
