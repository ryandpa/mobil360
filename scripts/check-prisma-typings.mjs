import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const prismaTypingsPath = path.join(root, "node_modules", ".prisma", "client", "index.d.ts");

if (!fs.existsSync(prismaTypingsPath)) {
  console.error(`[check:prisma-typings] Missing Prisma generated typings at: ${prismaTypingsPath}`);
  console.error("Run: npm run prisma:generate");
  process.exit(1);
}

const dts = fs.readFileSync(prismaTypingsPath, "utf8");
const required = ["PrismaClient", "Prisma"];
const missing = required.filter((name) => !dts.includes(name));
if (missing.length) {
  console.error(`[check:prisma-typings] Prisma typings look incomplete (missing: ${missing.join(", ")}).`);
  console.error("Fix: npm run prisma:generate (or reinstall node_modules and rerun).");
  process.exit(1);
}

process.stdout.write("[check:prisma-typings] OK\n");

