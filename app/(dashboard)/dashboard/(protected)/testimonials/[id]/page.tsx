import { notFound, redirect } from "next/navigation";
import TestimonialForm from "../../../../../../components/forms/testimonial-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";
import { prisma } from "../../../../../../lib/prisma";

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();

  const { id } = await params;
  const testimonialId = Number(id);
  if (!Number.isInteger(testimonialId) || testimonialId <= 0) {
    notFound();
  }

  let testimonial: {
    id: number;
    salesId: number;
    customerName: string;
    message: string;
    rating: number;
    photoUrl: string | null;
    createdAt: Date;
  } | null = null;

  try {
    testimonial = await prisma.testimonial.findUnique({
      where: { id: testimonialId },
      select: {
        id: true,
        salesId: true,
        customerName: true,
        message: true,
        rating: true,
        photoUrl: true,
        createdAt: true
      }
    });
  } catch {
    notFound();
  }

  if (!testimonial) notFound();
  if (session.user.role !== "admin" && testimonial.salesId !== session.user.salesId) {
    redirect("/dashboard/testimonials");
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Edit Testimoni</h1>
      <Card>
        <TestimonialForm testimonial={testimonial} submitUrl={`/api/testimonials/${testimonial.id}`} method="PATCH" />
      </Card>
    </div>
  );
}
