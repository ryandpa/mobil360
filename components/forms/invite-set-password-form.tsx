"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "../ui/button";
import Input from "../ui/input";
import { useCsrfToken } from "../lib/use-csrf-token";

export default function InviteSetPasswordForm({ token }: { token: string }) {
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

    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    if (!csrfToken) {
      await refresh();
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken },
        body: JSON.stringify({ token, password, csrfToken })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Gagal menyimpan password");
      setStatus("success");
      router.push("/dashboard/login");
      router.refresh();
    } catch (err: any) {
      setStatus("error");
      setError(err.message || "Terjadi kesalahan");
    }
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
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

