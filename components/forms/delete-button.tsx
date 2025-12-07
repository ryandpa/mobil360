"use client";

import { useRouter } from "next/navigation";
import Button from "../ui/button";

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

  const handleDelete = async () => {
    const ok = window.confirm(confirmMessage);
    if (!ok) return;
    const res = await fetch(url, { method: "DELETE" });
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
