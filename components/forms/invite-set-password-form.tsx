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
      router.refresh();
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
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <p className="text-xs text-slate-500">Minimal 8 karakter.</p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Konfirmasi password</label>
        <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={status === "loading" || !isReady}>
        {status === "loading" ? "Menyimpan..." : "Simpan Password"}
      </Button>
    </form>
  );
}
