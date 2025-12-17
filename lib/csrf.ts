import crypto from "crypto";
import { cookies } from "next/headers";

const CSRF_COOKIE = "csrfToken";

export function createCsrfToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

export async function getOrCreateCsrfToken(): Promise<string> {
  const existing = await getCsrfFromCookie();
  if (existing) {
    // Refresh cookie lifetime without rotating token (prevents mismatch across components).
    await setCsrfCookie(existing);
    return existing;
  }
  const token = createCsrfToken();
  await setCsrfCookie(token);
  return token;
}

export async function setCsrfCookie(token: string) {
  const store = await cookies();
  store.set(CSRF_COOKIE, token, {
    httpOnly: false, // must be readable by client for double-submit
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 // 1 hour
  });
}

export async function getCsrfFromCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(CSRF_COOKIE)?.value;
}

export async function verifyCsrfToken(bodyToken?: string): Promise<boolean> {
  const cookieToken = await getCsrfFromCookie();
  if (!cookieToken || !bodyToken) return false;
  // Avoid timingSafeEqual throw on length mismatch
  if (cookieToken.length !== bodyToken.length) return false;
  return crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(bodyToken));
}

export async function requireCsrfFromRequest(req: Request, bodyToken?: string | null): Promise<boolean> {
  const headerToken = req.headers.get("x-csrf-token") || req.headers.get("x-csrf");
  return verifyCsrfToken(headerToken || bodyToken || undefined);
}

export async function clearCsrfCookie() {
  const store = await cookies();
  store.delete(CSRF_COOKIE);
}
