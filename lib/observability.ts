import { NextResponse } from "next/server";

type JsonInit = number | ResponseInit | undefined;

function getInboundRequestId(req: Request) {
  return (
    req.headers.get("x-request-id") ||
    req.headers.get("x-vercel-id") ||
    req.headers.get("x-amzn-trace-id") ||
    null
  );
}

function randomRequestId() {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  if (c?.getRandomValues) {
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createApiResponder(req: Request) {
  const requestId = getInboundRequestId(req) ?? randomRequestId();
  const start = performance.now();

  const withObsHeaders = (res: Response) => {
    const durationMs = performance.now() - start;
    res.headers.set("x-request-id", requestId);
    res.headers.set("server-timing", `app;dur=${durationMs.toFixed(1)}`);
    return res;
  };

  return {
    requestId,
    json: (data: unknown, init?: JsonInit) => withObsHeaders(NextResponse.json(data, init as any))
  };
}
