import TestimonialForm from "../../../../../../components/forms/testimonial-form";
import Card from "../../../../../../components/ui/card";
import { requireAuth } from "../../../../../../lib/auth";

export default async function NewTestimonialPage() {
  await requireAuth();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Tambah Testimoni</h1>
      <Card>
        <TestimonialForm submitUrl="/api/testimonials" />
      </Card>
    </div>
  );
}
