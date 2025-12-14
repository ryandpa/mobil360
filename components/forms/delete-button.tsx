"use client";

import { useRouter } from "next/navigation";
import Button from "../ui/button";
import { useCsrfToken } from "../lib/use-csrf-token";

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

  const handleDelete = async () => {
    const ok = window.confirm(confirmMessage);
    if (!ok) return;
    if (!csrfToken) await refresh();
    const res = await fetch(url, { method: "DELETE", headers: { "x-csrf-token": csrfToken } });
    if (res.ok) {
      router.refresh();
    } else {
      alert("Gagal menghapus");
    }
  };

  return (
    <Button variant="danger" onClick={handleDelete}>
      {label}
    </Button>
  );
}
