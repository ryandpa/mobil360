export default function SalesPromoTestimoniSkeleton() {
  return (
    <section id="promo-testimoni" className="section scroll-mt-24 bg-[var(--m360-bg)] pt-8 sm:pt-16">
      <div className="container space-y-6">
        <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)]">
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="mt-2 h-6 w-40 rounded bg-slate-200" />
          <div className="mt-4 space-y-3">
            <div className="h-16 rounded-2xl bg-slate-100" />
            <div className="h-16 rounded-2xl bg-slate-100" />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)]">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="mt-2 h-6 w-44 rounded bg-slate-200" />
            <div className="mt-4 space-y-3">
              <div className="h-20 rounded-2xl bg-slate-100" />
              <div className="h-20 rounded-2xl bg-slate-100" />
            </div>
          </div>

          <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)]">
            <div className="h-4 w-20 rounded bg-slate-200" />
            <div className="mt-2 h-6 w-40 rounded bg-slate-200" />
            <div className="mt-4 space-y-3">
              <div className="h-10 rounded-xl bg-slate-100" />
              <div className="h-10 rounded-xl bg-slate-100" />
              <div className="h-24 rounded-xl bg-slate-100" />
              <div className="h-10 rounded-xl bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

