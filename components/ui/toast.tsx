"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { cn } from "../../lib/utils";

type ToastKind = "success" | "error";

type ToastItem = {
  id: string;
  kind: ToastKind;
  message: string;
};

type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

function makeId() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timeoutsRef = useRef<Record<string, number>>({});

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const t = timeoutsRef.current[id];
    if (t) window.clearTimeout(t);
    delete timeoutsRef.current[id];
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = makeId();
      setToasts((prev) => [...prev, { id, kind, message }].slice(-4));
      const ttl = kind === "success" ? 3000 : 5000;
      timeoutsRef.current[id] = window.setTimeout(() => remove(id), ttl);
    },
    [remove]
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message)
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex w-full max-w-md items-start justify-between gap-3 rounded-2xl border bg-white px-4 py-3 shadow-lg",
              t.kind === "success" ? "border-emerald-200" : "border-red-200"
            )}
          >
            <div className="flex items-start gap-2">
              <span
                className={cn(
                  "mt-0.5 inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  t.kind === "success" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                )}
                aria-hidden="true"
              >
                {t.kind === "success" ? "✓" : "!"}
              </span>
              <p className="text-sm text-slate-800">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              aria-label="Tutup"
            >
              Tutup
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: (_: string) => {},
      error: (_: string) => {}
    } satisfies ToastApi;
  }
  return ctx;
}

