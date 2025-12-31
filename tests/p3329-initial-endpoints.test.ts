import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

async function read(relPath: string) {
  const filePath = path.join(process.cwd(), ...relPath.split("/"));
  return await readFile(filePath, "utf8");
}

test("P3.3.29 adds public sales initial route", async () => {
  const src = await read("app/api/public/sales/[salesSlug]/initial/route.ts");
  assert.ok(src.includes("getPublicSalesInitial"), "public sales initial route should use shared initial helper");
});

test("P3.3.29 adds dashboard initial route", async () => {
  const src = await read("app/api/dashboard/initial/route.ts");
  assert.ok(src.includes("page=overview") || src.includes("parsePage"), "dashboard initial route should support overview/cars payloads");
});

test("public sales dealer page supports initial cars prop", async () => {
  const src = await read("components/public/sales-dealer-page.tsx");
  assert.ok(src.includes("initialCars"), "SalesDealerPage should accept initialCars to render listing quickly");
});

test("dashboard cars page uses dashboard initial for first load", async () => {
  const src = await read("app/(dashboard)/dashboard/(protected)/cars/page-client.tsx");
  assert.ok(src.includes("/api/dashboard/initial?page=cars"), "CarsPage should use dashboard initial endpoint");
});

