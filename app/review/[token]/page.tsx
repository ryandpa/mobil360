import { prisma } from "../../../lib/prisma";
import { notFound } from "next/navigation";
import ReviewForm from "./review-form"; // Client component

export const metadata = {
    title: "Tulis Ulasan - MobilHub",
    description: "Berikan ulasan pengalaman pembelian mobil Anda."
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;

    if (!token) return notFound();

    // Validate token
    const testimonial = await prisma.testimonial.findUnique({
        where: { token },
        include: { sales: { select: { name: true, photoUrl: true, dealership: true, city: true } } }
    });

    // Invalid conditions
    const isExpired = testimonial && testimonial.expiresAt && new Date() > testimonial.expiresAt;
    const isUsed = testimonial?.isUsed;

    if (!testimonial) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
                <div className="max-w-md text-center">
                    <h1 className="text-xl font-bold text-slate-900">Link Tidak Valid</h1>
                    <p className="mt-2 text-slate-600">Link review ini tidak ditemukan atau salah.</p>
                </div>
            </div>
        );
    }

    if (isUsed) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
                <div className="max-w-md text-center">
                    <h1 className="text-xl font-bold text-slate-900">Ulasan Sudah Terkirim</h1>
                    <p className="mt-2 text-slate-600">Link ini sudah digunakan untuk mengirim ulasan. Terima kasih atas partisipasi Anda!</p>
                </div>
            </div>
        );
    }

    if (isExpired) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
                <div className="max-w-md text-center">
                    <h1 className="text-xl font-bold text-red-600">Link Kadaluarsa</h1>
                    <p className="mt-2 text-slate-600">Maaf, link review ini sudah melewati batas waktu 48 jam.</p>
                    <p className="text-sm text-slate-500 mt-1">Silakan minta link baru kepada sales Anda.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-md space-y-8 bg-white p-8 shadow rounded-2xl">
                <div className="text-center">
                    <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Berikan Ulasan Anda</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900">Bagaimana pengalaman Anda?</h2>
                    <p className="mt-2 text-sm text-slate-600">
                        Bantu <span className="font-semibold text-slate-900">{testimonial.sales.name}</span> meningkatkan pelayanan mereka.
                    </p>
                </div>

                <div className="flex items-center justify-center gap-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={testimonial.sales.photoUrl || "https://placehold.co/96x96?text=Sales"}
                        className="h-12 w-12 rounded-full object-cover ring-2 ring-white"
                        alt={testimonial.sales.name}
                    />
                    <div className="text-left">
                        <p className="font-semibold text-slate-900">{testimonial.sales.name}</p>
                        <p className="text-xs text-slate-500">{testimonial.sales.dealership || "Sales Mobil"} • {testimonial.sales.city}</p>
                    </div>
                </div>

                <ReviewForm token={token} />
            </div>
        </div>
    );
}
