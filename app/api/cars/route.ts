import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { carSchema } from "../../../lib/validation";
import { getPlanConfigForSales } from "../../../lib/planConfig";
import { getMaxCarImagesForSales } from "../../../lib/planImages";
import type { Prisma } from "@prisma/client";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cars = await prisma.car.findMany({
    where: session.user.role === "admin" ? {} : { salesId: session.user.salesId || -1 },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json(cars);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = carSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const salesId = session.user.role === "admin" && body.salesId ? Number(body.salesId) : session.user.salesId!;
  if (!salesId) {
    return NextResponse.json({ error: "salesId is required" }, { status: 400 });
  }

  const sales = await prisma.sales.findUnique({ where: { id: salesId } });
  if (!sales) {
    return NextResponse.json({ error: "Sales not found" }, { status: 404 });
  }

  const planConfig = getPlanConfigForSales(sales);
  const activeCars = await prisma.car.count({ where: { salesId, isAvailable: true } });
  if (activeCars >= planConfig.maxCars) {
    return NextResponse.json(
      { error: "Car limit reached for your plan. Please upgrade your plan to add more cars." },
      { status: 403 }
    );
  }

  const images: { id?: number; url: string; order?: number }[] = body.images || [];
  const maxImages = getMaxCarImagesForSales(sales);
  if (images.length > maxImages) {
    return NextResponse.json(
      { error: `You reached the image limit for your plan (${maxImages} images).` },
      { status: 400 }
    );
  }

  const car = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const createdCar = await tx.car.create({
      data: {
        ...parsed.data,
        salesId
      }
    });

    if (images.length) {
      await tx.carImage.createMany({
        data: images.slice(0, maxImages).map((img, idx) => ({
          carId: createdCar.id,
          url: img.url,
          order: idx
        }))
      });
    }

    const imgs = await tx.carImage.findMany({
      where: { carId: createdCar.id },
      orderBy: { order: "asc" }
    });

    return { ...createdCar, images: imgs };
  });

  return NextResponse.json(car, { status: 201 });
}
