import { getServerSession } from "next-auth";
import ExcelJS from "exceljs";
import { Prisma } from "@prisma/client";
import { authOptions } from "./auth";
import { prisma } from "./prisma";
import { createApiResponder } from "./observability";

function parseDateParam(value: string | null) {
  if (!value) return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [_, y, mo, d] = m;
  const dt = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), 0, 0, 0, 0));
  return Number.isFinite(dt.getTime()) ? dt : null;
}

function startOfDayUtc(dt: Date) {
  return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 0, 0, 0, 0));
}

function endOfDayUtc(dt: Date) {
  return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 23, 59, 59, 999));
}

function formatYmd(dt: Date) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function leadStatus(clickCount: number) {
  if (clickCount >= 3) return "Hot";
  if (clickCount === 2) return "Warm";
  return "New";
}

export async function exportWhatsAppLeadsXlsx(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  const role = session.user.role;
  const isAdmin = role === "admin";
  const salesIdFromSession = session.user.salesId;
  if (!isAdmin && !salesIdFromSession) return api.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(req.url);
  const fromParam = parseDateParam(url.searchParams.get("from"));
  const toParam = parseDateParam(url.searchParams.get("to"));
  const entrypointParam = url.searchParams.get("entrypoint");
  const salesIdParam = url.searchParams.get("salesId");

  const now = new Date();
  const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const from = startOfDayUtc(fromParam ?? defaultFrom);
  const to = endOfDayUtc(toParam ?? now);

  const entrypoint = entrypointParam ? entrypointParam.trim() : "";
  const entrypointFilter = entrypoint ? entrypoint : null;

  const salesIdFilter = isAdmin && salesIdParam && salesIdParam.trim() ? salesIdParam.trim() : null;

  const whereSqlParts: Prisma.Sql[] = [
    Prisma.sql`wc.last_clicked_at >= ${from}`,
    Prisma.sql`wc.last_clicked_at <= ${to}`
  ];
  if (!isAdmin) whereSqlParts.push(Prisma.sql`wc.sales_id = CAST(${String(salesIdFromSession)} AS text)`);
  else if (salesIdFilter) whereSqlParts.push(Prisma.sql`wc.sales_id = CAST(${salesIdFilter} AS text)`);
  if (entrypointFilter) whereSqlParts.push(Prisma.sql`wc.entrypoint = ${entrypointFilter}`);

  const whereSql = Prisma.sql`WHERE ${Prisma.join(whereSqlParts, " AND ")}`;

  const rows = await prisma.$queryRaw<
    Array<{
      id: number;
      sales_id: string;
      car_id: string | null;
      entrypoint: string;
      page_path: string | null;
      referrer: string | null;
      user_agent: string | null;
      session_id: string;
      click_count: number;
      first_clicked_at: Date;
      last_clicked_at: Date;
      created_at: Date;
      car_brand: string | null;
      car_model: string | null;
      car_year: number | null;
    }>
  >(
    Prisma.sql`
      SELECT
        wc.id,
        wc.sales_id,
        wc.car_id,
        wc.entrypoint,
        wc.page_path,
        wc.referrer,
        wc.user_agent,
        wc.session_id,
        wc.click_count,
        wc.first_clicked_at,
        wc.last_clicked_at,
        wc.created_at,
        c.brand AS car_brand,
        c.model AS car_model,
        c.year AS car_year
      FROM whatsapp_click wc
      LEFT JOIN "Car" c ON c.id::text = wc.car_id
      ${whereSql}
      ORDER BY wc.last_clicked_at DESC
    `
  );

  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Leads");
  sheet.columns = [
    { header: "id", key: "id", width: 10 },
    { header: "sales_id", key: "sales_id", width: 14 },
    { header: "car_id", key: "car_id", width: 14 },
    { header: "car_title", key: "car_title", width: 26 },
    { header: "entrypoint", key: "entrypoint", width: 16 },
    { header: "lead_status", key: "lead_status", width: 10 },
    { header: "click_count", key: "click_count", width: 12 },
    { header: "first_clicked_at", key: "first_clicked_at", width: 20 },
    { header: "last_clicked_at", key: "last_clicked_at", width: 20 },
    { header: "created_at", key: "created_at", width: 20 },
    { header: "page_path", key: "page_path", width: 30 },
    { header: "referrer", key: "referrer", width: 40 },
    { header: "user_agent", key: "user_agent", width: 40 },
    { header: "session_id", key: "session_id", width: 36 }
  ];
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: "A1", to: "N1" };
  sheet.getRow(1).font = { bold: true };

  const byStatus = new Map<string, { rows: number; clicks: number }>();
  const byEntrypoint = new Map<string, { rows: number; clicks: number }>();
  const byCar = new Map<string, { title: string; clicks: number }>();

  for (const r of rows) {
    const title =
      r.car_brand && r.car_model && r.car_year
        ? `${r.car_brand} ${r.car_model} ${r.car_year}`
        : r.car_id
          ? `Car ${r.car_id}`
          : "-";
    const status = leadStatus(r.click_count);

    sheet.addRow({
      id: r.id,
      sales_id: r.sales_id,
      car_id: r.car_id ?? "",
      car_title: title,
      entrypoint: r.entrypoint,
      lead_status: status,
      click_count: r.click_count,
      first_clicked_at: r.first_clicked_at,
      last_clicked_at: r.last_clicked_at,
      created_at: r.created_at,
      page_path: r.page_path ?? "",
      referrer: r.referrer ?? "",
      user_agent: r.user_agent ?? "",
      session_id: r.session_id
    });

    const s = byStatus.get(status) ?? { rows: 0, clicks: 0 };
    s.rows += 1;
    s.clicks += r.click_count;
    byStatus.set(status, s);

    const e = byEntrypoint.get(r.entrypoint) ?? { rows: 0, clicks: 0 };
    e.rows += 1;
    e.clicks += r.click_count;
    byEntrypoint.set(r.entrypoint, e);

    if (r.car_id) {
      const c = byCar.get(r.car_id) ?? { title, clicks: 0 };
      c.clicks += r.click_count;
      byCar.set(r.car_id, c);
    }
  }

  const summary = workbook.addWorksheet("Summary");
  summary.views = [{ state: "frozen", ySplit: 1 }];

  summary.addRow(["Counts by lead_status"]);
  summary.getRow(1).font = { bold: true };
  summary.addRow(["lead_status", "rows", "clicks"]);
  summary.getRow(2).font = { bold: true };
  for (const status of ["Hot", "Warm", "New"]) {
    const v = byStatus.get(status) ?? { rows: 0, clicks: 0 };
    summary.addRow([status, v.rows, v.clicks]);
  }

  summary.addRow([]);
  const startEntrypointRow = summary.rowCount + 1;
  summary.addRow(["Totals by entrypoint"]);
  summary.getRow(startEntrypointRow).font = { bold: true };
  summary.addRow(["entrypoint", "rows", "clicks"]);
  summary.getRow(startEntrypointRow + 1).font = { bold: true };
  for (const [ep, v] of Array.from(byEntrypoint.entries()).sort((a, b) => b[1].clicks - a[1].clicks)) {
    summary.addRow([ep, v.rows, v.clicks]);
  }

  summary.addRow([]);
  const startTopCarsRow = summary.rowCount + 1;
  summary.addRow(["Top 10 cars by clicks"]);
  summary.getRow(startTopCarsRow).font = { bold: true };
  summary.addRow(["car_id", "car_title", "clicks"]);
  summary.getRow(startTopCarsRow + 1).font = { bold: true };
  for (const [carId, v] of Array.from(byCar.entries()).sort((a, b) => b[1].clicks - a[1].clicks).slice(0, 10)) {
    summary.addRow([carId, v.title, v.clicks]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `whatsapp-leads-${formatYmd(new Date())}.xlsx`;

  return new Response(Buffer.from(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=\"${filename}\"`
    }
  });
}

