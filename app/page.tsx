import { prisma } from "../lib/prisma";
import SEOHead from "../components/seo/seo-head";
import { Suspense } from "react";
import HomeContent, { SalesWithRelations } from "../components/home/home-content";

export const revalidate = 60;

export default async function HomePage() {
  let salesList: SalesWithRelations[] = [];
  try {
    salesList = await prisma.sales.findMany({
      take: 3,
      include: {
        cars: { where: { isAvailable: true }, take: 2, orderBy: { createdAt: "desc" } },
        promos: { take: 1, orderBy: { createdAt: "desc" } },
        testimonials: { take: 1, orderBy: { createdAt: "desc" } }
      }
    });
  } catch {
    salesList = [];
  }

  return (
    <>
      <SEOHead
        title="Platform Profil Sales Mobil & Katalog"
        description="Temukan sales mobil terpercaya dan katalog mobil terkini. Profil lengkap dengan promo, testimoni, dan kontak WhatsApp."
        canonicalPath="/"
        ogImage="/images/og-default.jpg"
      />
      <Suspense fallback={null}>
      <HomeContent salesList={salesList} />
      </Suspense>
    </>
  );
}
