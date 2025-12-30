import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

test("dashboard stats avoids parallel Prisma query bursts", async () => {
  const filePath = path.join(process.cwd(), "app", "api", "dashboard", "stats", "route.ts");
  const src = await readFile(filePath, "utf8");

  assert.ok(!src.includes("Promise.all"), "Do not use Promise.all() with Prisma in dashboard summary (pool contention).");
});

