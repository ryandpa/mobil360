import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { Prisma } from "@prisma/client";

function toIntOrNull(input: string | null) {
  if (!input) return null;
  const n = Number(input);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.salesId && session?.user?.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const waEntrypoint = url.searchParams.get("waEntrypoint");
  const waCarId = url.searchParams.get("waCarId");

  const salesId = session.user.role === "admin" ? undefined : session.user.salesId ?? undefined;
  const salesIdText = salesId ? String(salesId) : null;

  const entrypointFilter = waEntrypoint && waEntrypoint !== "all" ? waEntrypoint : null;
  const carIdFilter = (() => {
    if (!waCarId || waCarId === "all") return null;
    return toIntOrNull(waCarId);
  })();

  const entrypoints = await prisma.$queryRaw<{ entrypoint: string }[]>(
    Prisma.sql`
      SELECT DISTINCT "entrypoint"
      FROM whatsapp_click
      ${salesIdText ? Prisma.sql`WHERE sales_id = CAST(${salesIdText} AS text)` : Prisma.empty}
      ORDER BY "entrypoint" ASC
    `
  );

  const carIdsRaw = await prisma.$queryRaw<{ car_id: string }[]>(
    Prisma.sql`
      SELECT DISTINCT car_id
      FROM whatsapp_click
      WHERE car_id IS NOT NULL
      ${salesIdText ? Prisma.sql`AND sales_id = CAST(${salesIdText} AS text)` : Prisma.empty}
    `
  );

  const carIds = carIdsRaw
    .map((x) => Number(String(x.car_id)))
    .filter((x): x is number => Number.isInteger(x) && x > 0);

  const cars = carIds.length
    ? await prisma.car.findMany({
        where: { id: { in: carIds } },
        select: { id: true, brand: true, model: true, year: true }
      })
    : [];

  const whereSqlParts: Prisma.Sql[] = [];
  if (salesIdText) whereSqlParts.push(Prisma.sql`sales_id = CAST(${salesIdText} AS text)`);
  if (entrypointFilter) whereSqlParts.push(Prisma.sql`entrypoint = ${entrypointFilter}`);
  if (carIdFilter) whereSqlParts.push(Prisma.sql`car_id = CAST(${String(carIdFilter)} AS text)`);
  const whereSql =
    whereSqlParts.length > 0 ? Prisma.sql`WHERE ${Prisma.join(whereSqlParts, " AND ")}` : Prisma.empty;

  const grouped = await prisma.$queryRaw<
    Array<{
      entrypoint: string;
      carId: string | null;
      clicks: bigint;
      firstSeen: Date;
      lastSeen: Date;
    }>
  >(
    Prisma.sql`
      SELECT
        entrypoint AS "entrypoint",
        car_id AS "carId",
        SUM(click_count) AS "clicks",
        MIN(first_clicked_at) AS "firstSeen",
        MAX(last_clicked_at) AS "lastSeen"
      FROM whatsapp_click
      ${whereSql}
      GROUP BY entrypoint, car_id
      ORDER BY MAX(last_clicked_at) DESC
    `
  );

  const latestSamples = await prisma.$queryRaw<
    Array<{ entrypoint: string; carId: string | null; pagePath: string | null; referrer: string | null }>
  >(
    Prisma.sql`
      SELECT DISTINCT ON (entrypoint, car_id)
        entrypoint AS "entrypoint",
        car_id AS "carId",
        page_path AS "pagePath",
        referrer AS "referrer"
      FROM whatsapp_click
      ${whereSql}
      ORDER BY entrypoint, car_id, last_clicked_at DESC
    `
  );

  const sampleByKey = new Map<string, { pagePath: string | null; referrer: string | null }>();
  for (const row of latestSamples) sampleByKey.set(`${row.entrypoint}::${row.carId ?? "null"}`, row);

  return api.json(
    {
      entrypoints,
      cars,
      grouped: grouped.map((g) => ({
        entrypoint: g.entrypoint,
        carId: g.carId,
        clicks: Number(g.clicks),
        firstSeen: g.firstSeen.toISOString(),
        lastSeen: g.lastSeen.toISOString(),
        sample: sampleByKey.get(`${g.entrypoint}::${g.carId ?? "null"}`) ?? null
      }))
    },
    {
      status: 200,
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" }
    }
  );
}

