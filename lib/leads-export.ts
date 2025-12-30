import { getServerSession } from "next-auth";
import ExcelJS from "exceljs";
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

export async function exportLeadsXlsx(req: Request) {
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
  const salesIdParam = url.searchParams.get("salesId");

  const now = new Date();
  const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const from = startOfDayUtc(fromParam ?? defaultFrom);
  const to = endOfDayUtc(toParam ?? now);

  const salesIdFilter = isAdmin && salesIdParam && salesIdParam.trim() ? Number(salesIdParam) : null;
  if (isAdmin && salesIdParam && salesIdParam.trim() && (!salesIdFilter || !Number.isInteger(salesIdFilter))) {
    return api.json({ error: "Invalid salesId" }, { status: 400 });
  }

  const salesId = isAdmin ? salesIdFilter ?? null : salesIdFromSession ?? null;
  if (!isAdmin && !salesId) return api.json({ error: "Forbidden" }, { status: 403 });

  const leads = await prisma.lead.findMany({
    where: {
      ...(salesId ? { salesId } : {}),
      createdAt: { gte: from, lte: to },
      NOT: { source: { startsWith: "WA_CLICK:" } }
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      salesId: true,
      name: true,
      phone: true,
      email: true,
      city: true,
      carInterest: true,
      message: true,
      source: true,
      status: true,
      lastContactedAt: true,
      createdAt: true
    }
  });

  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Leads");
  sheet.columns = [
    { header: "id", key: "id", width: 10 },
    { header: "salesId", key: "salesId", width: 10 },
    { header: "name", key: "name", width: 20 },
    { header: "phone", key: "phone", width: 16 },
    { header: "email", key: "email", width: 26 },
    { header: "city", key: "city", width: 16 },
    { header: "carInterest", key: "carInterest", width: 28 },
    { header: "message", key: "message", width: 40 },
    { header: "source", key: "source", width: 20 },
    { header: "status", key: "status", width: 12 },
    { header: "lastContactedAt", key: "lastContactedAt", width: 20 },
    { header: "createdAt", key: "createdAt", width: 20 }
  ];
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: "A1", to: "L1" };
  sheet.getRow(1).font = { bold: true };

  const byStatus = new Map<string, number>();
  const bySource = new Map<string, number>();

  for (const lead of leads) {
    sheet.addRow({
      id: lead.id,
      salesId: lead.salesId,
      name: lead.name,
      phone: lead.phone,
      email: lead.email ?? "",
      city: lead.city ?? "",
      carInterest: lead.carInterest ?? "",
      message: lead.message ?? "",
      source: lead.source,
      status: lead.status,
      lastContactedAt: lead.lastContactedAt ?? "",
      createdAt: lead.createdAt
    });

    byStatus.set(lead.status, (byStatus.get(lead.status) ?? 0) + 1);
    bySource.set(lead.source, (bySource.get(lead.source) ?? 0) + 1);
  }

  const summary = workbook.addWorksheet("Summary");
  summary.views = [{ state: "frozen", ySplit: 1 }];
  summary.addRow(["Counts by status"]);
  summary.getRow(1).font = { bold: true };
  summary.addRow(["status", "rows"]);
  summary.getRow(2).font = { bold: true };
  for (const [status, count] of Array.from(byStatus.entries()).sort((a, b) => b[1] - a[1])) {
    summary.addRow([status, count]);
  }

  summary.addRow([]);
  const sourceHeaderRow = summary.rowCount + 1;
  summary.addRow(["Totals by source"]);
  summary.getRow(sourceHeaderRow).font = { bold: true };
  summary.addRow(["source", "rows"]);
  summary.getRow(sourceHeaderRow + 1).font = { bold: true };
  for (const [source, count] of Array.from(bySource.entries()).sort((a, b) => b[1] - a[1])) {
    summary.addRow([source, count]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `leads-${formatYmd(new Date())}.xlsx`;

  return new Response(Buffer.from(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=\"${filename}\"`
    }
  });
}
