import { NextResponse } from "next/server";
import { createCsrfToken, setCsrfCookie } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const token = createCsrfToken();
  await setCsrfCookie(token);
  return api.json({ token });
}
