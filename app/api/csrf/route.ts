import { NextResponse } from "next/server";
import { getOrCreateCsrfToken } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const token = await getOrCreateCsrfToken();
  return api.json(
    { token },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0"
      }
    }
  );
}
