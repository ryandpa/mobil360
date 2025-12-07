import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { testimonialSchema } from "../../../../lib/validation";

async function ownsTestimonial(id: number, salesId?: number | null, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (!salesId) return false;
  const testimonial = await prisma.testimonial.findUnique({ where: { id } });
  return testimonial?.salesId === salesId;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const testimonial = await prisma.testimonial.findUnique({ where: { id: Number(id) } });
  if (!testimonial) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(testimonial);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsTestimonial(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const testimonial = await prisma.testimonial.update({
    where: { id: numericId },
    data: parsed.data
  });

  return NextResponse.json(testimonial);
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await context.params;
  const numericId = Number(id);

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsTestimonial(numericId, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.testimonial.delete({ where: { id: numericId } });
  return NextResponse.json({ success: true });
}
