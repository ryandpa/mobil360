import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { token, customerName, message, rating, photoUrl } = body;

        if (!token) {
            return NextResponse.json({ error: "Token invalid" }, { status: 400 });
        }

        // Find token
        const testimonial = await prisma.testimonial.findUnique({
            where: { token }
        });

        if (!testimonial) {
            return NextResponse.json({ error: "Link tidak ditemukan" }, { status: 404 });
        }

        if (testimonial.isUsed) {
            return NextResponse.json({ error: "Link ini sudah digunakan" }, { status: 400 });
        }

        if (testimonial.expiresAt && new Date() > testimonial.expiresAt) {
            return NextResponse.json({ error: "Link sudah kadaluarsa" }, { status: 400 });
        }

        // Update draft to actual testimonial
        const updated = await prisma.testimonial.update({
            where: { id: testimonial.id },
            data: {
                customerName: customerName || "Customer",
                message: message || "",
                rating: Number(rating) || 5,
                photoUrl: photoUrl || "",
                isUsed: true,
                isVisible: false // Review first
            }
        });

        return NextResponse.json({ success: true, testimonial: updated });

    } catch (error) {
        console.error("Error submitting testimonial:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
