"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUpload from "../../../components/forms/image-upload"; // Adjust path if needed
import { useToast } from "../../../components/ui/toast"; // Adjust path if needed

export default function ReviewForm({ token }: { token: string }) {
    const router = useRouter();
    // const { toast } = useToast(); // Assuming Toast is available here, or use simple alert

    const [form, setForm] = useState({
        customerName: "",
        message: "",
        rating: 5,
        photoUrl: ""
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.customerName || !form.message) {
            setError("Mohon lengkapi nama dan pesan.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/testimonials/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...form, token })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Gagal mengirim ulasan");

            setSuccess(true);
        } catch (err: any) {
            setError(err.message || "Terjadi kesalahan.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="text-center py-8 animate-in fade-in duration-500">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 mb-4">
                    <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                </div>
                <h3 className="text-xl font-bold text-slate-900">Terima Kasih!</h3>
                <p className="mt-2 text-slate-600">Ulasan Anda telah kami terima.</p>
                <p className="text-sm text-slate-500 mt-1">Ulasan akan muncul di profil sales setelah ditinjau.</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Nama Anda</label>
                <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                />
            </div>

            <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Rating</label>
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setForm({ ...form, rating: star })}
                            className={`text-2xl transition-colors ${star <= form.rating ? "text-yellow-400" : "text-slate-300"
                                }`}
                        >
                            ★
                        </button>
                    ))}
                </div>
                <p className="text-xs text-slate-500">Pilih jumlah bintang (1-5)</p>
            </div>

            <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Pengalaman Anda</label>
                <textarea
                    required
                    rows={4}
                    placeholder="Ceritakan pengalaman Anda membeli mobil..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
            </div>

            <div className="space-y-1">
                {/* Reusing existing ImageUpload component */}
                {/* We assume ImageUpload handles file upload to Supabase and returns URL */}
                {/* If folderType='testimonial' exists in usage, we use it. */}
                <ImageUpload
                    label="Foto (Opsional - Serah Terima)"
                    name="review-photo"
                    value={form.photoUrl}
                    folderType="testimonial"
                    onChange={(url) => setForm({ ...form, photoUrl: url })}
                    helpText="Upload foto saat terima mobil."
                />
            </div>

            {error && <p className="text-sm font-medium text-red-600 bg-red-50 p-2 rounded">{error}</p>}

            <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
                {loading ? "Mengirim..." : "Kirim Ulasan"}
            </button>
        </form>
    );
}
