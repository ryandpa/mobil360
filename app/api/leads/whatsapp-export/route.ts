import { exportWhatsAppLeadsXlsx } from "../../../../lib/whatsapp-export";

export const runtime = "nodejs";

export async function GET(req: Request) {
  return exportWhatsAppLeadsXlsx(req);
}

