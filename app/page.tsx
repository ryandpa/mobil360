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
      select: {
        id: true,
        name: true,
        city: true,
        slug: true,
        photoUrl: true,
        bio: true,
        promos: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true, validUntil: true }
        },
        cars: {
          where: { isAvailable: true },
          take: 2,
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, brand: true, model: true, year: true, priceOtr: true }
        },
        testimonials: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: { id: true, message: true, customerName: true }
        }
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
