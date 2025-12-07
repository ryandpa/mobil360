export const siteConfig = {
  name: "Mobil360",
  domain: "mobil360.web.id",
  baseUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mobil360.web.id").replace(/\/+$/, ""),
  defaultTitle: "Mobil360 - Platform Profil Sales Mobil",
  defaultDescription: "Platform untuk profil sales mobil dan katalog mobil di berbagai kota di Indonesia.",
  defaultOgImage: "/images/og-default.jpg"
};

export function absoluteUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteConfig.baseUrl}${cleanPath}`;
}

export function buildSalesJsonLd(sales: {
  name: string;
  city?: string | null;
  slug: string;
  phone?: string | null;
  photoUrl?: string | null;
  brand?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: `${sales.name}${sales.brand ? ` - Sales ${sales.brand}` : " - Sales Mobil"}`,
    url: absoluteUrl(`/${sales.slug}`),
    image: sales.photoUrl || undefined,
    address: sales.city
      ? {
          "@type": "PostalAddress",
          addressLocality: sales.city,
          addressRegion: "Indonesia"
        }
      : undefined,
    telephone: sales.phone || undefined,
    areaServed: sales.city || undefined,
    brand: sales.brand || undefined
  };
}
