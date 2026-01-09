import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
// @ts-ignore
import { v4 as uuidv4 } from "uuid";

// force-refresh

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.salesId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const salesId = session.user.salesId;

        // Limit check: sales can only have max 5 active (unused) links
        const activeLinksCount = await prisma.testimonial.count({
            where: {
                salesId: Number(salesId),
                isUsed: false,
                expiresAt: { gt: new Date() }
            }
        });

        if (activeLinksCount >= 5) {
            return NextResponse.json(
                { error: "Maksimal 5 link aktif. Silakan gunakan atau tungggu link yang ada kadaluarsa." },
                { status: 400 }
            );
        }

        const token = uuidv4();
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 48); // 48 hours

        const testimonial = await prisma.testimonial.create({
            data: {
                salesId: Number(salesId),
                customerName: "Draft",
                message: "",
                rating: 0,
                token: token,
                expiresAt: expiresAt,
                isUsed: false,
                isVisible: false
            }
        });

        return NextResponse.json({
            success: true,
            link: `https://mobilhub.id/review/${token}`,
            token,
            expiresAt
        });

    } catch (error) {
        console.error("Error generating testimonial link:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
