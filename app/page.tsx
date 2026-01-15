import { prisma } from "../lib/prisma";
import SEOHead from "../components/seo/seo-head";
import { Suspense } from "react";
import HomeContent, { SalesWithRelations } from "../components/home/home-content";

export const revalidate = 60;

export default async function HomePage() {
  let salesList: SalesWithRelations[] = [];
  const serverNowIso = new Date().toISOString();
  try {
    salesList = await prisma.sales.findMany({
      take: 3,
      where: { isEnabled: true, user: { is: { role: "sales" } }, cars: { some: { isAvailable: true } } },
      select: {
        id: true,
        name: true,
        city: true,
        slug: true,
        photoUrl: true,
        bio: true,
        cars: {
          where: { isAvailable: true },
          take: 2,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            brand: true,
            model: true,
            year: true,
            priceOtr: true,
            imageUrl: true,
            promoEnabled: true,
            promoLabel: true,
            promoPrice: true,
            promoStartAt: true,
            promoEndAt: true
          }
        }
      }
    });
  } catch {
    salesList = [];
  }

  return (
    <>
      <SEOHead
        title="Jual Beli Mobil Harga Cash Terbaik & Dealer Resmi"
        description="Pusat jual beli mobil baru & bekas terpercaya. Temukan harga cash terbaik, promo dealer resmi terdekat, dan review lengkap. Transaksi aman & transparan."
        canonicalPath="/"
        ogImage="/images/og-default.jpg"
        keywords={`Jual Mobil, Harga Mobil ${new Date().getFullYear()}, Mobil SUV Terbaik, Dealer Mobil Terdekat, Harga Cash Mobil, Promo Mobil Baru`}
      />
      <Suspense fallback={<div className="min-h-screen bg-[var(--m360-bg)]" />}>
        <HomeContent salesList={salesList} serverNowIso={serverNowIso} />
      </Suspense>
    </>
  );
}
