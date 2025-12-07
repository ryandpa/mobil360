import { notFound, redirect } from "next/navigation";
import TestimonialForm from "../../../../../../components/forms/testimonial-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";
import { prisma } from "../../../../../../lib/prisma";

export default async function EditTestimonialPage({ params }: { params: { id: string } }) {
  const session = await requireAuth();
  const testimonial = await prisma.testimonial.findUnique({ where: { id: Number(params.id) } });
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
