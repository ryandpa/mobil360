"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "../ui/button";
import { useCsrfToken } from "../lib/use-csrf-token";
import { useToast } from "../ui/toast";

export default function DeleteButton({
  url,
  label = "Hapus",
  confirmMessage = "Yakin ingin menghapus data ini?"
}: {
  url: string;
  label?: string;
  confirmMessage?: string;
}) {
  const router = useRouter();
  const { csrfToken, refresh } = useCsrfToken();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (loading) return;
    const ok = window.confirm(confirmMessage);
    if (!ok) return;
    setLoading(true);
    try {
      const token = csrfToken || (await refresh());
      if (!token) throw new Error("CSRF token belum siap. Silakan coba lagi.");
      const res = await fetch(url, { method: "DELETE", headers: { "x-csrf-token": token } });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Gagal menghapus");
      }
      toast.success("Berhasil dihapus");
      router.refresh();
    } catch (e: any) {
      toast.error(e?.message || "Gagal menghapus");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="danger" onClick={handleDelete} disabled={loading}>
      {loading ? "Menghapus..." : label}
    </Button>
  );
}
