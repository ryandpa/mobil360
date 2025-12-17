import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { carSchema } from "../../../../lib/validation";
import { getPlanConfigForSales } from "../../../../lib/planConfig";
import { getMaxCarImagesForSales } from "../../../../lib/planImages";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { createApiResponder } from "../../../../lib/observability";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

async function ensureOwnership(id: number, salesId?: number | null, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (!salesId) return false;
  const car = await prisma.car.findUnique({ where: { id } });
  return car?.salesId === salesId;
}

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  const car = await prisma.car.findUnique({
    where: { id },
    include: { images: { orderBy: { order: "asc" } }, sales: true }
  });

  if (!car) return api.json({ error: "Not found" }, { status: 404 });
  return api.json(car);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ensureOwnership(id, session.user.salesId, session.user.role === "admin");
  if (!allowed) return api.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const parsed = carSchema.safeParse(body);
  if (!parsed.success) {
    return api.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const car = await prisma.car.findUnique({ where: { id }, include: { sales: true, images: true } });
  if (!car) return api.json({ error: "Not found" }, { status: 404 });

  // plan limit for images
  const _planConfig = getPlanConfigForSales(car.sales); // kept (even if unused) for future checks
  const maxImages = getMaxCarImagesForSales(car.sales);

  const incomingImages: { id?: number; url: string; order?: number }[] = body.images || [];
  if (incomingImages.length > maxImages) {
    return api.json(
      { error: `You reached the image limit for your plan (${maxImages} images).` },
      { status: 400 }
    );
  }

  if (body.images) {
    const incomingIds = Array.from(
      new Set(incomingImages.flatMap((img) => (img.id ? [Number(img.id)] : [])))
    );

    if (incomingIds.length) {
      const ownedCount = await prisma.carImage.count({
        where: { carId: id, id: { in: incomingIds } }
      });
      if (ownedCount !== incomingIds.length) {
        return api.json({ error: "Invalid car image id" }, { status: 400 });
      }
    }
  }

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const updatedCar = await tx.car.update({
      where: { id },
      data: parsed.data
    });

    if (body.images) {
      const idsToKeep = Array.from(
        new Set(incomingImages.flatMap((img) => (img.id ? [Number(img.id)] : [])))
      );

      await tx.carImage.deleteMany({
        where: { carId: id, NOT: { id: { in: idsToKeep.length ? idsToKeep : [0] } } }
      });

      for (const [idx, img] of incomingImages.entries()) {
        if (img.id) {
          await tx.carImage.update({
            where: { id: Number(img.id) },
            data: { url: img.url, order: idx }
          });
          continue;
        }

        await tx.carImage.create({
          data: { carId: id, url: img.url, order: idx }
        });
      }
    }

    const images = await tx.carImage.findMany({
      where: { carId: id },
      orderBy: { order: "asc" }
    });

    return { ...updatedCar, images };
  });

  revalidatePath("/");
  revalidatePath(`/${car.sales.slug}`);

  return api.json(updated);
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await requireCsrfFromRequest(req))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const allowed = await ensureOwnership(id, session.user.salesId, session.user.role === "admin");
  if (!allowed) return api.json({ error: "Forbidden" }, { status: 403 });

  const existing = await prisma.car.findUnique({ where: { id }, include: { sales: true } });
  if (!existing) return api.json({ error: "Not found" }, { status: 404 });

  await prisma.car.delete({ where: { id } });

  revalidatePath("/");
  revalidatePath(`/${existing.sales.slug}`);

  return api.json({ success: true });
}
