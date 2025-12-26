import { exportLeadsXlsx } from "../../../../lib/leads-export";

export const runtime = "nodejs";

export async function GET(req: Request) {
  return exportLeadsXlsx(req);
}
