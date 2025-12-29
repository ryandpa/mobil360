import EditTestimonialPageClient from "./page-client";

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const { id } = (await params) as any;
  const testimonialId = Number(id);
  return <EditTestimonialPageClient id={testimonialId} />;
}
