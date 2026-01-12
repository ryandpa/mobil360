"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "../ui/button";
import Input from "../ui/input";
import { useCsrfToken } from "../lib/use-csrf-token";

async function safeJson(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export default function InviteSetPasswordForm({
  token,
  email,
  purpose = "set-password"
}: {
  token: string;
  email: string;
  purpose?: "set-password" | "reset-password";
}) {
  const router = useRouter();
  const { csrfToken, loading: csrfLoading, refresh } = useCsrfToken();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const isReady = useMemo(() => !!token && !!csrfToken && !csrfLoading, [token, csrfToken, csrfLoading]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) return setError("Password minimal 8 karakter.");
    if (password !== confirm) return setError("Konfirmasi password tidak sama.");

    setStatus("loading");
    try {
      let tokenToSend = csrfToken;
      if (!tokenToSend) {
        await refresh();
        throw new Error("CSRF token belum siap. Silakan coba klik 'Simpan Password' sekali lagi.");
      }

      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": tokenToSend
        },
        body: JSON.stringify({ token, password })
      });

      const data = await safeJson(res);

      if (!res.ok) {
        const msg = data && typeof data === "object" && "error" in data ? (data as any).error : null;
        throw new Error(msg || (typeof data === "string" ? data : "") || "Gagal menyimpan password");
      }

      setStatus("success");
      router.push(purpose === "reset-password" ? "/dashboard/login?reset=1" : "/dashboard/login?activated=1");
    } catch (err: any) {
      setStatus("error");
      setError(err?.message || "Terjadi kesalahan");
    }
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Email</label>
        <Input value={email} readOnly />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Password baru</label>
        <div className="relative">
          <Input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
            tabIndex={-1}
          >
            {showPassword ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" /></svg>
            )}
            <span className="sr-only">{showPassword ? "Sembunyikan password" : "Tampilkan password"}</span>
          </button>
        </div>
        <p className="text-xs text-slate-500">Minimal 8 karakter.</p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Konfirmasi password</label>
        <div className="relative">
          <Input
            type={showConfirm ? "text" : "password"}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
            tabIndex={-1}
          >
            {showConfirm ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" /></svg>
            )}
            <span className="sr-only">{showConfirm ? "Sembunyikan password" : "Tampilkan password"}</span>
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={status === "loading" || !isReady}>
        {status === "loading" ? "Menyimpan..." : "Simpan Password"}
      </Button>
    </form>
  );
}
