import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { carSchema } from "../../../../lib/validation";
import { getPlanConfigForSales } from "../../../../lib/planConfig";
import { getMaxCarImagesForSales } from "../../../../lib/planImages";
import { Prisma } from "@prisma/client";

async function ensureOwnership(id: number, salesId?: number | null, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (!salesId) return false;
  const car = await prisma.car.findUnique({ where: { id } });
  return car?.salesId === salesId;
}

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  const car = await prisma.car.findUnique({
    where: { id },
    include: { images: { orderBy: { order: "asc" } }, sales: true }
  });

  if (!car) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(car);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ensureOwnership(id, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = carSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const car = await prisma.car.findUnique({ where: { id }, include: { sales: true, images: true } });
  if (!car) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // plan limit for images
  const planConfig = getPlanConfigForSales(car.sales);
  const maxImages = getMaxCarImagesForSales(car.sales);
  const incomingImages: { id?: number; url: string; order?: number }[] = body.images || [];
  if (incomingImages.length > maxImages) {
    return NextResponse.json(
      { error: `You reached the image limit for your plan (${maxImages} images).` },
      { status: 400 }
    );
  }

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const updatedCar = await tx.car.update({
      where: { id },
      data: parsed.data
    });

    if (body.images) {
      const idsToKeep = incomingImages.filter((img) => img.id).map((img) => Number(img.id));
      await tx.carImage.deleteMany({
        where: { carId: id, NOT: { id: { in: idsToKeep.length ? idsToKeep : [0] } } }
      });

      await Promise.all(
        incomingImages.map((img, idx) =>
          tx.carImage.upsert({
            where: { id: img.id ?? 0 },
            update: { url: img.url, order: idx },
            create: { carId: id, url: img.url, order: idx }
          })
        )
      );
    }

    const images = await tx.carImage.findMany({ where: { carId: id }, orderBy: { order: "asc" } });
    return { ...updatedCar, images };
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ensureOwnership(id, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.car.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
