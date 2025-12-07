import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import bcrypt from "bcrypt";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { profileSchema } from "../../../lib/validation";

const salesSchema = profileSchema
  .omit({ email: true })
  .extend({
    email: z.string().email(),
    slug: z.string().min(2),
    dealership: z.string().optional().nullable()
  });

function generatePassword(length = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  let pwd = "";
  for (let i = 0; i < length; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sales = await prisma.sales.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(sales);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = salesSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  // Buat password auto-generate untuk login sales baru
  const plainPassword = generatePassword(10);
  const hashed = await bcrypt.hash(plainPassword, 10);

  const sales = await prisma.sales.create({
    data: {
      ...parsed.data,
      paymentStatus: "paid"
    }
  });

  // Buat akun user terkait
  await prisma.user.create({
    data: {
      email: parsed.data.email,
      password: hashed,
      role: "sales",
      salesId: sales.id
    }
  });

  return NextResponse.json({ sales, password: plainPassword }, { status: 201 });
}
