function Line({ className }: { className: string }) {
  return <div className={`rounded bg-slate-200/70 ${className}`} />;
}

export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--m360-bg-soft)]">
      <section className="py-10">
        <div className="container grid gap-8 lg:grid-cols-2 animate-pulse">
          <div className="space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-200/70" />
            <div className="flex flex-wrap gap-2">
              <div className="h-7 w-24 rounded-full bg-slate-200/70" />
              <div className="h-7 w-28 rounded-full bg-slate-200/70" />
              <div className="h-7 w-20 rounded-full bg-slate-200/70" />
              <div className="h-7 w-24 rounded-full bg-slate-200/70" />
            </div>
          </div>

          <div className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            <div className="space-y-2">
              <Line className="h-3 w-24" />
              <Line className="h-8 w-5/6" />
              <Line className="h-6 w-1/2" />
              <Line className="h-4 w-2/3" />
            </div>

            <div className="space-y-2">
              <Line className="h-5 w-40" />
              <Line className="h-4 w-full" />
              <Line className="h-4 w-11/12" />
              <Line className="h-4 w-4/5" />
            </div>

            <div className="space-y-3 rounded-xl bg-[var(--m360-bg-soft)] p-4 ring-1 ring-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-slate-200/70" />
                <div className="space-y-2">
                  <Line className="h-4 w-28" />
                  <Line className="h-3 w-20" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="h-10 flex-1 rounded-lg bg-slate-200/70" />
                <div className="h-10 flex-1 rounded-lg bg-slate-200/70" />
              </div>
              <Line className="h-4 w-40" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

