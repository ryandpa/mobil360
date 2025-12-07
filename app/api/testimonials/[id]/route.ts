import { NextResponse } from "next/server";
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

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const testimonial = await prisma.testimonial.findUnique({ where: { id: Number(params.id) } });
  if (!testimonial) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(testimonial);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const id = Number(params.id);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsTestimonial(id, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const testimonial = await prisma.testimonial.update({
    where: { id },
    data: parsed.data
  });

  return NextResponse.json(testimonial);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const id = Number(params.id);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await ownsTestimonial(id, session.user.salesId, session.user.role === "admin");
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.testimonial.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
