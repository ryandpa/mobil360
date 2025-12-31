"use client";

import { useMemo, useState } from "react";
import Button from "../ui/button";
import Input from "../ui/input";
import { useCsrfToken } from "../lib/use-csrf-token";

type Props = {
  salesId: number;
  email?: string | null;
};

type ActionKind = "invite" | "reset";

function kindLabel(kind: ActionKind) {
  return kind === "reset" ? "Kirim reset password" : "Resend invite";
}

export default function SalesInviteActions({ salesId, email }: Props) {
  const { csrfToken, refresh } = useCsrfToken();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [lastKind, setLastKind] = useState<ActionKind | null>(null);

  const canSend = useMemo(() => !!email, [email]);

  const run = async (kind: ActionKind) => {
    if (!canSend) return;
    setStatus("loading");
    setError(null);
    setInviteUrl(null);
    setExpiresAt(null);
    setLastKind(kind);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const endpoint = kind === "reset" ? "reset-password" : "resend-invite";
      const res = await fetch(`/api/sales/${salesId}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ csrfToken: token })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Gagal memproses");
      setInviteUrl(json?.inviteUrl || null);
      setExpiresAt(json?.expiresAt || null);
      setStatus("success");
    } catch (err: any) {
      setError(err?.message || "Terjadi kesalahan");
      setStatus("error");
    }
  };

  const onCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="secondary"
          className="w-full max-w-[180px] justify-center"
          onClick={() => run("invite")}
          disabled={!canSend || status === "loading"}
        >
          Resend invite
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full max-w-[180px] justify-center"
          onClick={() => run("reset")}
          disabled={!canSend || status === "loading"}
        >
          Kirim reset password
        </Button>
      </div>

      {!canSend ? <p className="text-xs text-slate-500">Email belum diisi, tidak bisa kirim tautan.</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      {inviteUrl ? (
        <div className="space-y-1">
          <p className="text-xs text-slate-600">
            {lastKind ? `${kindLabel(lastKind)} berhasil. Kirim tautan ini ke sales:` : "Kirim tautan ini ke sales:"}
          </p>
          <div className="flex min-w-0 items-center gap-2">
            <Input value={inviteUrl} readOnly className="min-w-0 truncate" />
            <Button type="button" variant="secondary" className="shrink-0" onClick={onCopy}>
              Copy
            </Button>
          </div>
          {expiresAt ? (
            <p className="text-xs text-slate-500">Berlaku sampai: {new Date(expiresAt).toLocaleString("id-ID")}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
