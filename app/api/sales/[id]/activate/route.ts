import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcrypt";
import { z } from "zod";
import { authOptions } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";

const activateSchema = z.object({
  plan: z.enum(["growth", "business", "enterprise"]).default("growth"),
  planExpiresAt: z.string().optional().nullable()
});

function generatePassword(length = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  let pwd = "";
  for (let i = 0; i < length; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
}

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";
  if (!session?.user || !isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idParam } = await context.params;
  const id = Number(idParam);

  const body = await req.json();
  const parsed = activateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const sales = await prisma.sales.findUnique({ where: { id } });
  if (!sales) return NextResponse.json({ error: "Sales not found" }, { status: 404 });
  if (!sales.email) return NextResponse.json({ error: "Sales email is required to activate login." }, { status: 400 });
  if (sales.paymentStatus === "paid") {
    return NextResponse.json({ error: "Sales already active." }, { status: 400 });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: sales.email } });
  if (existingUser) {
    return NextResponse.json({ error: "User already exists for this email." }, { status: 400 });
  }

  const tempPassword = generatePassword(10);
  const hashed = await bcrypt.hash(tempPassword, 10);

  const planExpiresAt = parsed.data.planExpiresAt ? new Date(parsed.data.planExpiresAt) : null;

  await prisma.$transaction([
    prisma.sales.update({
      where: { id },
      data: {
        paymentStatus: "paid",
        plan: parsed.data.plan,
        planExpiresAt
      }
    }),
    prisma.user.create({
      data: {
        email: sales.email,
        password: hashed,
        role: "sales",
        salesId: sales.id
      }
    })
  ]);

  return NextResponse.json({
    success: true,
    email: sales.email,
    password: tempPassword
  });
}
