export const siteConfig = {
  name: "MobilHub",
  domain: "mobilhub.id",
  baseUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mobilhub.id").replace(/\/+$/, ""),
  defaultTitle: "MobilHub - Platform Profil Sales Mobil",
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
  whatsapp?: string | null;
}) {
  const contactPoints: any[] = [];
  if (sales.whatsapp) {
    contactPoints.push({
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: `+${sales.whatsapp.replace(/[^0-9]/g, "")}`,
      availableLanguage: ["id"]
    });
  }
  if (sales.phone) {
    contactPoints.push({
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: sales.phone,
      availableLanguage: ["id"]
    });
  }

  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: `${sales.name}${sales.brand ? ` - Sales ${sales.brand}` : " - Sales Mobil"}`,
    url: absoluteUrl(`/sales/${sales.slug}`),
    image: sales.photoUrl || undefined,
    address: sales.city
      ? {
          "@type": "PostalAddress",
          addressLocality: sales.city,
          addressRegion: "Indonesia"
        }
      : undefined,
    telephone: sales.phone || undefined,
    contactPoint: contactPoints.length ? contactPoints : undefined,
    areaServed: sales.city || undefined,
    brand: sales.brand || undefined
  };
}
