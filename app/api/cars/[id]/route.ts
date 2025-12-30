import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { carSchema } from "../../../../lib/validation";
import { getPlanConfigForSales } from "../../../../lib/planConfig";
import { getMaxCarImagesForSales } from "../../../../lib/planImages";
import { requireCsrfFromRequest } from "../../../../lib/csrf";
import { createApiResponder } from "../../../../lib/observability";
import { revalidatePath, revalidateTag } from "next/cache";
import { Powertrain, Prisma } from "@prisma/client";

function parseDateTimeOrNull(value: unknown) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isFinite(d.getTime()) ? d : null;
}

function normalizeIncomingImages(images: { id?: number; url: string; order?: number }[]) {
  const cleaned = images
    .filter((img) => Boolean(img?.url))
    .map((img) => ({
      id: img.id ? Number(img.id) : undefined,
      url: img.url,
      order: typeof img.order === "number" ? img.order : undefined
    }));

  const hasOrder = cleaned.some((img) => typeof img.order === "number");
  const sorted = hasOrder
    ? [...cleaned].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : cleaned;

  const seen = new Set<string>();
  const deduped: typeof sorted = [];
  for (const img of sorted) {
    const key = img.id ? `id:${img.id}` : `url:${img.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(img);
  }

  return deduped;
}

function areImagesEqual(
  a: Array<{ id?: number; url: string; order: number }>,
  b: Array<{ id?: number; url: string; order: number }>
) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    const bi = b[i];
    if ((ai.id ?? null) !== (bi.id ?? null)) return false;
    if (ai.url !== bi.url) return false;
    if (ai.order !== bi.order) return false;
  }
  return true;
}

function isTransactionStartTimeout(err: unknown) {
  const msg = typeof (err as any)?.message === "string" ? (err as any).message : "";
  return msg.includes("Transaction API error") && msg.includes("Unable to start a transaction");
}

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) return api.json({ error: "Invalid id" }, { status: 400 });

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin = session.user.role === "admin" || session.user.role === "owner";
  const salesId = session.user.salesId ?? null;
  if (!isAdmin && !salesId) return api.json({ error: "Forbidden" }, { status: 403 });

  const where = isAdmin ? { id } : { id, salesId: salesId as number };
  const car = await prisma.car.findFirst({
    where,
    include: { images: { orderBy: { order: "asc" } }, sales: true }
  });

  if (!car) return api.json({ error: "Not found" }, { status: 404 });
  return api.json(car, {
    status: 200,
    headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" }
  });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    const { id: idParam } = await context.params;
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return api.json({ error: "Invalid id" }, { status: 400 });

    if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

    const isAdmin = session.user.role === "admin" || session.user.role === "owner";
    const salesId = session.user.salesId ?? null;
    if (!isAdmin && !salesId) return api.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = carSchema.safeParse(body);
    if (!parsed.success) {
      return api.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const promoStartAt = parseDateTimeOrNull(parsed.data.promoStartAt);
    const promoEndAt = parseDateTimeOrNull(parsed.data.promoEndAt);
    if (typeof parsed.data.promoStartAt === "string" && parsed.data.promoStartAt.trim() && !promoStartAt) {
      return api.json({ error: "Tanggal mulai promo tidak valid" }, { status: 400 });
    }
    if (typeof parsed.data.promoEndAt === "string" && parsed.data.promoEndAt.trim() && !promoEndAt) {
      return api.json({ error: "Tanggal berakhir promo tidak valid" }, { status: 400 });
    }
    if (promoStartAt && promoEndAt && promoEndAt.getTime() <= promoStartAt.getTime()) {
      return api.json({ error: "Tanggal berakhir promo harus setelah tanggal mulai" }, { status: 400 });
    }
    if (typeof parsed.data.promoPrice === "number" && parsed.data.promoPrice > parsed.data.priceOtr) {
      return api.json({ error: "Harga promo harus lebih kecil atau sama dengan harga OTR" }, { status: 400 });
    }

    const data = {
      ...parsed.data,
      engineCapacityCc:
        parsed.data.powertrain === Powertrain.LISTRIK ? null : parsed.data.engineCapacityCc ?? null,
      promoStartAt,
      promoEndAt
    };

    const car = await prisma.car.findUnique({
      where: { id },
      include: { sales: true, images: { orderBy: { order: "asc" } } }
    });
    if (!car) return api.json({ error: "Not found" }, { status: 404 });
    if (!isAdmin && car.salesId !== salesId) return api.json({ error: "Forbidden" }, { status: 403 });

    // plan limit for images
    const planConfig = getPlanConfigForSales(car.sales);
    const promoAllowed = Boolean(planConfig.canUsePromos);
    const maxImages = getMaxCarImagesForSales(car.sales);

    if (!promoAllowed) {
      (data as any).promoEnabled = false;
      (data as any).promoLabel = null;
      (data as any).promoText = null;
      (data as any).promoPrice = null;
      (data as any).promoStartAt = null;
      (data as any).promoEndAt = null;
    } else if (!(data as any).promoEnabled) {
      (data as any).promoLabel = null;
      (data as any).promoText = null;
      (data as any).promoPrice = null;
      (data as any).promoStartAt = null;
      (data as any).promoEndAt = null;
    }

    const imagesProvided = Array.isArray(body.images);
    const incomingImages: { id?: number; url: string; order: number }[] = imagesProvided
      ? normalizeIncomingImages(body.images || []).map((img, idx) => ({ ...img, order: idx }))
      : [];

    const existingImages: { id?: number; url: string; order: number }[] = (car.images || []).map((img, idx) => ({
      id: img.id,
      url: img.url,
      order: idx
    }));

    const imagesChanged = imagesProvided ? !areImagesEqual(existingImages, incomingImages) : false;

    if (imagesProvided && incomingImages.length > maxImages) {
      return api.json({ error: `You reached the image limit for your plan (${maxImages} images).` }, { status: 400 });
    }

    if (imagesProvided) {
      const existingIds = new Set<number>(car.images.map((img) => img.id));
      const incomingIds = Array.from(new Set(incomingImages.flatMap((img) => (img.id ? [Number(img.id)] : []))));
      for (const incomingId of incomingIds) {
        if (!existingIds.has(incomingId)) return api.json({ error: "Invalid car image id" }, { status: 400 });
      }
    }

    let updatedCar: any;
    let images: any[];

    if (!imagesProvided || !imagesChanged) {
      updatedCar = await prisma.car.update({ where: { id }, data: data as any });
      images = car.images ?? [];
    } else {
      const incomingById = new Map<number, { url: string; order: number }>();
      for (const img of incomingImages) {
        if (!img.id) continue;
        incomingById.set(Number(img.id), { url: img.url, order: img.order });
      }

      const existingById = new Map<number, { url: string; order: number }>();
      for (const img of car.images) existingById.set(img.id, { url: img.url, order: img.order });

      const idsToDelete = car.images.map((img) => img.id).filter((existingId) => !incomingById.has(existingId));
      const toCreate = incomingImages.filter((img) => !img.id);
      const toUpdateIds = Array.from(incomingById.keys()).filter((imgId) => {
        const incoming = incomingById.get(imgId)!;
        const existing = existingById.get(imgId);
        if (!existing) return false;
        return existing.url !== incoming.url || existing.order !== incoming.order;
      });

      const runTx = async () =>
        prisma.$transaction(
          async (tx: Prisma.TransactionClient) => {
            const nextCar = await tx.car.update({ where: { id }, data: data as any });

            if (idsToDelete.length) {
              await tx.carImage.deleteMany({ where: { carId: id, id: { in: idsToDelete } } });
            }

            if (toCreate.length) {
              await tx.carImage.createMany({
                data: toCreate.map((img) => ({ carId: id, url: img.url, order: img.order }))
              });
            }

            if (toUpdateIds.length) {
              const urlWhens = toUpdateIds.map((imgId) => Prisma.sql`WHEN ${imgId} THEN ${incomingById.get(imgId)!.url}`);
              const orderWhens = toUpdateIds.map((imgId) => Prisma.sql`WHEN ${imgId} THEN ${incomingById.get(imgId)!.order}`);
              await tx.$executeRaw(
                Prisma.sql`
                  UPDATE "CarImage"
                  SET
                    url = CASE id ${Prisma.join(urlWhens, " ")} ELSE url END,
                    "order" = CASE id ${Prisma.join(orderWhens, " ")} ELSE "order" END
                  WHERE id IN (${Prisma.join(toUpdateIds)})
                `
              );
            }

            return nextCar;
          },
          // Keep transactions short, but wait longer for a connection under load.
          { maxWait: 10000, timeout: 20000 }
        );

      try {
        updatedCar = await runTx();
      } catch (err) {
        if (!isTransactionStartTimeout(err)) throw err;
        await new Promise((r) => setTimeout(r, 200));
        updatedCar = await runTx();
      }

      images = await prisma.carImage.findMany({ where: { carId: id }, orderBy: { order: "asc" } });
    }

    revalidatePath("/");
    revalidatePath(`/${car.sales.slug}`);
    revalidatePath(`/car/${id}`);
    revalidateTag(`car:${id}`, "default");
    revalidateTag(`sales:${car.salesId}`, "default");

    return api.json({ ...updatedCar, images });
  } catch (err: any) {
    const message =
      typeof err?.message === "string"
        ? err.message
        : "Gagal menyimpan data (server error)";

    // Prisma errors are often not returned as JSON unless caught explicitly.
    console.error("[cars/:id PATCH] error:", err);
    return api.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  const { id: idParam } = await context.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) return api.json({ error: "Invalid id" }, { status: 400 });

  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await requireCsrfFromRequest(req))) {
    return api.json({ error: "Invalid CSRF token" }, { status: 400 });
  }

  const isAdmin = session.user.role === "admin" || session.user.role === "owner";
  const salesId = session.user.salesId ?? null;
  if (!isAdmin && !salesId) return api.json({ error: "Forbidden" }, { status: 403 });

  const existing = await prisma.car.findUnique({ where: { id }, include: { sales: true } });
  if (!existing) return api.json({ error: "Not found" }, { status: 404 });
  if (!isAdmin && existing.salesId !== salesId) return api.json({ error: "Forbidden" }, { status: 403 });

  await prisma.car.delete({ where: { id } });

  revalidatePath("/");
  revalidatePath(`/${existing.sales.slug}`);
  revalidatePath(`/car/${id}`);
  revalidateTag(`car:${id}`, "default");
  revalidateTag(`sales:${existing.salesId}`, "default");

  return api.json({ success: true });
}
