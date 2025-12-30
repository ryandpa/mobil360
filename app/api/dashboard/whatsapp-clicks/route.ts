import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { createApiResponder } from "../../../../lib/observability";
import { Prisma } from "@prisma/client";

function toIntOrNull(input: string | null | undefined) {
  if (!input) return null;
  const n = Number(input);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return api.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const limit = (() => {
    const raw = url.searchParams.get("limit");
    const n = raw ? Number(raw) : 100;
    return Number.isInteger(n) && n > 0 ? Math.min(n, 300) : 100;
  })();

  const highlightId = toIntOrNull(url.searchParams.get("highlight"));
  const adminSalesId = toIntOrNull(url.searchParams.get("salesId"));

  const salesId = session.user.role === "admin" ? adminSalesId ?? undefined : session.user.salesId ?? undefined;
  if (!salesId && session.user.role !== "admin") return api.json({ error: "Unauthorized" }, { status: 401 });
  const salesIdText = salesId ? String(salesId) : null;

  const whereSql = salesIdText ? Prisma.sql`WHERE sales_id = CAST(${salesIdText} AS text)` : Prisma.empty;

  const rows = await prisma.$queryRaw<
    Array<{
      id: number;
      salesId: string;
      carId: string | null;
      entrypoint: string;
      pagePath: string | null;
      referrer: string | null;
      clickCount: number;
      firstClickedAt: Date;
      lastClickedAt: Date;
    }>
  >(
    Prisma.sql`
      SELECT
        id,
        sales_id AS "salesId",
        car_id AS "carId",
        entrypoint AS "entrypoint",
        page_path AS "pagePath",
        referrer AS "referrer",
        click_count AS "clickCount",
        first_clicked_at AS "firstClickedAt",
        last_clicked_at AS "lastClickedAt"
      FROM whatsapp_click
      ${whereSql}
      ORDER BY last_clicked_at DESC
      LIMIT ${limit}
    `
  );

  const includeHighlight =
    typeof highlightId === "number" && highlightId > 0 && !rows.some((r) => r.id === highlightId);

  const highlightRow = includeHighlight
    ? await prisma.$queryRaw<
        Array<{
          id: number;
          salesId: string;
          carId: string | null;
          entrypoint: string;
          pagePath: string | null;
          referrer: string | null;
          clickCount: number;
          firstClickedAt: Date;
          lastClickedAt: Date;
        }>
      >(
        Prisma.sql`
          SELECT
            id,
            sales_id AS "salesId",
            car_id AS "carId",
            entrypoint AS "entrypoint",
            page_path AS "pagePath",
            referrer AS "referrer",
            click_count AS "clickCount",
            first_clicked_at AS "firstClickedAt",
            last_clicked_at AS "lastClickedAt"
          FROM whatsapp_click
          WHERE id = ${highlightId!}
          ${salesIdText ? Prisma.sql`AND sales_id = CAST(${salesIdText} AS text)` : Prisma.empty}
          LIMIT 1
        `
      )
    : [];

  const merged = includeHighlight && highlightRow[0] ? [highlightRow[0], ...rows] : rows;

  const carIds = Array.from(
    new Set(
      merged
        .map((r) => Number(String(r.carId ?? "")))
        .filter((x): x is number => Number.isInteger(x) && x > 0)
    )
  );

  const cars = carIds.length
    ? await prisma.car.findMany({
        where: { id: { in: carIds } },
        select: { id: true, brand: true, model: true, year: true }
      })
    : [];

  return api.json(
    {
      items: merged.map((r) => ({
        id: r.id,
        carId: r.carId,
        entrypoint: r.entrypoint,
        pagePath: r.pagePath,
        referrer: r.referrer,
        clickCount: Number(r.clickCount),
        firstClickedAt: r.firstClickedAt.toISOString(),
        lastClickedAt: r.lastClickedAt.toISOString()
      })),
      cars
    },
    { status: 200, headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=60" } }
  );
}

