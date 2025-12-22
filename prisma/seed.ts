import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";

async function main() {
  const password = process.env.SEED_USER_PASSWORD || "Ryzensmobil360";
  const hashed = await bcrypt.hash(password, 10);
  const dickyPassword = await bcrypt.hash("12345678", 10);

  const sales = await prisma.sales.upsert({
    where: { slug: "ryzen-owner" },
    update: {
      plan: "business",
      planExpiresAt: new Date(new Date().setMonth(new Date().getMonth() + 1)),
      paymentStatus: "paid"
    },
    create: {
      name: "Ryzen",
      phone: "0812000111",
      whatsapp: "0812000111",
      email: "ryzens.dev@gmail.com",
      city: "Jakarta",
      dealership: "MobilHub Dealer Jakarta",
      photoUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
      slug: "ryzen-owner",
      bio: "Owner MobilHub yang siap membantu Anda menemukan mobil terbaik dengan harga transparan.",
      plan: "business",
      planExpiresAt: new Date(new Date().setMonth(new Date().getMonth() + 1)),
      paymentStatus: "paid"
    }
  });

  await prisma.user.upsert({
    where: { email: "ryzens.dev@gmail.com" },
    update: { salesId: sales.id, role: "admin" },
    create: {
      email: "ryzens.dev@gmail.com",
      password: hashed,
      role: "admin",
      salesId: sales.id
    }
  });

  const dicky = await prisma.sales.upsert({
    where: { slug: "dicky" },
    update: {
      plan: "growth",
      planExpiresAt: null,
      paymentStatus: "paid"
    },
    create: {
      name: "Dicky",
      phone: "08123456789",
      whatsapp: "08123456789",
      email: "dicky@gmail.com",
      city: "Jakarta",
      dealership: "MobilHub Dealer Jakarta",
      photoUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
      slug: "dicky",
      bio: "Sales MobilHub, siap bantu cari mobil terbaik untuk Anda.",
      plan: "growth",
      planExpiresAt: null,
      paymentStatus: "paid"
    }
  });

  await prisma.user.upsert({
    where: { email: "dicky@gmail.com" },
    update: { salesId: dicky.id, role: "sales" },
    create: {
      email: "dicky@gmail.com",
      password: dickyPassword,
      role: "sales",
      salesId: dicky.id
    }
  });

  await prisma.car.deleteMany({ where: { salesId: sales.id } });
  await prisma.promo.deleteMany({ where: { salesId: sales.id } });
  await prisma.testimonial.deleteMany({ where: { salesId: sales.id } });
  await prisma.lead.deleteMany({ where: { salesId: sales.id } });

  await prisma.car.createMany({
    data: [
      {
        salesId: sales.id,
        name: "SUV Kuat untuk Keluarga",
        brand: "Toyota",
        model: "Fortuner VRZ",
        year: 2024,
        priceOtr: 575000000,
        transmission: "Automatic",
        color: "Hitam",
        description: "SUV tangguh dengan kabin luas, nyaman untuk perjalanan jarak jauh.",
        imageUrl: "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=1000&q=80"
      },
      {
        salesId: sales.id,
        name: "City Car Irit",
        brand: "Honda",
        model: "Brio RS",
        year: 2023,
        priceOtr: 235000000,
        transmission: "Automatic",
        color: "Kuning",
        description: "Kompak, lincah, dan hemat untuk pemakaian harian di dalam kota.",
        imageUrl: "https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1000&q=80"
      }
    ]
  });

  await prisma.promo.createMany({
    data: [
      {
        salesId: sales.id,
        title: "Bonus Aksesori Original",
        description: "Dapatkan paket aksesoris original untuk pembelian bulan ini.",
        validUntil: new Date(new Date().setMonth(new Date().getMonth() + 1))
      },
      {
        salesId: sales.id,
        title: "Gratis Asuransi 1 Tahun",
        description: "Khusus unit tertentu, gratis asuransi komprehensif 1 tahun.",
        validUntil: new Date(new Date().setMonth(new Date().getMonth() + 2))
      }
    ]
  });

  await prisma.testimonial.createMany({
    data: [
      {
        salesId: sales.id,
        customerName: "Budi Santoso",
        message: "Pelayanan cepat dan jelas. Semua proses dibantu sampai mobil dikirim!",
        rating: 5,
        photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80"
      },
      {
        salesId: sales.id,
        customerName: "Siti Aulia",
        message: "Ryzen sangat responsif, menjelaskan fitur dengan detail, harga transparan.",
        rating: 5,
        photoUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80"
      }
    ]
  });

  await prisma.lead.createMany({
    data: [
      {
        salesId: sales.id,
        name: "Rina",
        phone: "08123456789",
        email: "rina@example.com",
        city: "Jakarta",
        carInterest: "Toyota Fortuner",
        message: "Butuh unit segera untuk keluarga.",
        source: "landing-page"
      },
      {
        salesId: sales.id,
        name: "Dewi",
        phone: "08129876543",
        email: "dewi@example.com",
        city: "Depok",
        carInterest: "Honda Brio",
        message: "Tanya stok warna putih.",
        source: "profile"
      }
    ]
  });

  console.log("Database seeded. Login with:", {
    admin: { email: "ryzens.dev@gmail.com", password },
    sales: { email: "dicky@gmail.com", password: "12345678" }
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
