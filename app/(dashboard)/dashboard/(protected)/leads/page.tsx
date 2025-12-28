import Card from "../../../../../components/ui/card";
import { prisma } from "../../../../../lib/prisma";
import { requireAuth } from "../../../../../lib/auth";
import LeadsTable from "../../../../../components/leads/leads-table";
import { formatDateTime } from "../../../../../lib/utils";
import { Prisma } from "@prisma/client";
import ExportDropdown from "../../../../../components/leads/export-dropdown";

function carTitle(car: { brand: string; model: string; year: number }) {
  return `${car.brand} ${car.model} ${car.year}`;
}

export default async function LeadsPage({
  searchParams
}: {
  searchParams: Promise<{ waEntrypoint?: string; waCarId?: string; from?: string; to?: string; highlight?: string }>;
}) {
  const session = await requireAuth();
  const salesId = session.user.role === "admin" ? undefined : session.user.salesId;
  const salesIdText = salesId ? String(salesId) : null;
  const { waEntrypoint, waCarId, from: fromQuery, to: toQuery, highlight } = await searchParams;
  const highlightLeadId = (() => {
    const n = Number(highlight);
    return Number.isInteger(n) && n > 0 ? n : null;
  })();

  const leads = await prisma.lead.findMany({
    where: salesId ? { salesId } : {},
    orderBy: { createdAt: "desc" }
  });

  const entrypointFilter = waEntrypoint && waEntrypoint !== "all" ? waEntrypoint : null;
  const carIdFilter = (() => {
    if (!waCarId || waCarId === "all") return null;
    const n = Number(waCarId);
    return Number.isInteger(n) && n > 0 ? n : null;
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
  const carById = new Map(cars.map((c) => [c.id, c]));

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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
          <p className="text-sm text-slate-600">Daftar prospek masuk dari formulir atau WhatsApp.</p>
        </div>
        <div className="flex justify-end">
          <ExportDropdown from={fromQuery} to={toQuery} />
        </div>
      </div>
      <Card className="overflow-x-auto">
        <LeadsTable
          highlightLeadId={highlightLeadId}
          initialLeads={leads.map((l) => ({
            id: l.id,
            name: l.name,
            phone: l.phone,
            email: l.email ?? null,
            city: l.city ?? null,
            carInterest: l.carInterest ?? null,
            message: l.message ?? null,
            source: l.source,
            status: l.status,
            createdAt: l.createdAt.toISOString(),
            lastContactedAt: l.lastContactedAt ? l.lastContactedAt.toISOString() : null
          }))}
        />
      </Card>

      <div className="pt-2">
        <h2 className="text-xl font-bold text-slate-900">WhatsApp Clicks</h2>
        <p className="text-sm text-slate-600">Ringkasan klik WhatsApp dari halaman publik (digrup per entrypoint & unit).</p>
      </div>

      <Card className="overflow-x-auto">
        <div className="space-y-4 p-4">
          <form method="get" className="grid gap-3 sm:grid-cols-3 sm:items-end">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Entrypoint</label>
              <select
                name="waEntrypoint"
                defaultValue={waEntrypoint || "all"}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                {entrypoints.map((e) => (
                  <option key={e.entrypoint} value={e.entrypoint}>
                    {e.entrypoint}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Unit</label>
              <select
                name="waCarId"
                defaultValue={waCarId || "all"}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">Semua</option>
                {cars
                  .slice()
                  .sort((a, b) => carTitle(a).localeCompare(carTitle(b)))
                  .map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {carTitle(c)}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="submit"
                className="rounded-xl bg-[var(--m360-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--m360-magenta-glow)]"
              >
                Terapkan
              </button>
            </div>
          </form>

          {grouped.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada klik WhatsApp tercatat.</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-600">
                  <th className="px-3 py-2">Entrypoint</th>
                  <th className="px-3 py-2">Unit</th>
                  <th className="px-3 py-2">Clicks</th>
                  <th className="px-3 py-2">First seen</th>
                  <th className="px-3 py-2">Last seen</th>
                  <th className="px-3 py-2">Page</th>
                  <th className="px-3 py-2">Referrer</th>
                </tr>
              </thead>
              <tbody>
                {grouped.map((g) => {
                  const key = `${g.entrypoint}::${g.carId ?? "null"}`;
                  const sample = sampleByKey.get(key);
                  const parsedCarId =
                    typeof g.carId === "string" ? Number(g.carId) : null;
                  const car =
                    typeof parsedCarId === "number" && Number.isInteger(parsedCarId)
                      ? carById.get(parsedCarId)
                      : null;

                  return (
                    <tr key={key} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-slate-900">{g.entrypoint}</td>
                      <td className="px-3 py-2 text-slate-700">{car ? carTitle(car) : "-"}</td>
                      <td className="px-3 py-2 text-slate-700">{Number(g.clicks)}</td>
                      <td className="px-3 py-2 text-slate-700">{formatDateTime(g.firstSeen)}</td>
                      <td className="px-3 py-2 text-slate-700">{formatDateTime(g.lastSeen)}</td>
                      <td className="px-3 py-2 text-slate-700">{sample?.pagePath || "-"}</td>
                      <td className="px-3 py-2 text-slate-700">
                        {sample?.referrer ? (
                          <span className="block max-w-[320px] truncate" title={sample.referrer}>
                            {sample.referrer}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
