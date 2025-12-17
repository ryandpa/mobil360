"use client";

import { useCallback, useEffect, useState } from "react";

export function useCsrfToken() {
  const [csrfToken, setCsrfToken] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async (): Promise<string> => {
    setLoading(true);
    try {
      const res = await fetch("/api/csrf", { cache: "no-store" });
      if (!res.ok) return "";
      const json = await res.json().catch(() => ({}));
      const token = typeof json?.token === "string" ? json.token : "";
      if (token) setCsrfToken(token);
      return token;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { csrfToken, loading, refresh };
}
