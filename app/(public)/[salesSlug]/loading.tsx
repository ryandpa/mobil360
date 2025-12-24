function SkeletonLine({ className }: { className: string }) {
  return <div className={`rounded bg-slate-200/70 ${className}`} />;
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
      <div className="aspect-video w-full rounded-xl bg-slate-200/70" />
      <div className="mt-3 space-y-2">
        <SkeletonLine className="h-4 w-5/6" />
        <SkeletonLine className="h-4 w-2/3" />
        <SkeletonLine className="h-4 w-1/2" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <SkeletonLine className="h-9 w-full rounded-xl" />
          <SkeletonLine className="h-9 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)]">
      {/* HEADER + NAV (skeleton) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[var(--m360-dark-purple)] text-white backdrop-blur">
        <div className="container flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-5 w-24 rounded bg-white/20" />
            <span className="hidden h-6 w-px bg-white/20 sm:inline-block" />
            <div className="hidden h-3 w-36 rounded bg-white/15 sm:block" />
          </div>
          <div className="hidden items-center gap-4 sm:flex">
            <div className="h-3 w-10 rounded bg-white/15" />
            <div className="h-3 w-14 rounded bg-white/15" />
            <div className="h-3 w-24 rounded bg-white/15" />
            <div className="h-3 w-14 rounded bg-white/15" />
          </div>
          <div className="h-9 w-9 rounded-xl bg-white/15 sm:hidden" />
        </div>
      </header>

      <div className="bg-[linear-gradient(180deg,var(--m360-dark-purple)_0%,rgba(232,75,95,0.14)_36%,var(--m360-bg-soft)_100%)] pb-24 lg:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 animate-pulse">
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            {/* MAIN (listing) */}
            <div className="space-y-4">
              {/* Mobile profile card */}
              <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-100 lg:hidden">
                <div className="flex items-start gap-3">
                  <div className="h-14 w-14 rounded-2xl bg-slate-200/70" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <SkeletonLine className="h-4 w-2/3" />
                    <SkeletonLine className="h-3 w-1/2" />
                    <SkeletonLine className="h-3 w-5/6" />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="h-10 rounded-2xl bg-slate-200/70" />
                  <div className="h-10 rounded-2xl bg-slate-200/70" />
                  <div className="h-10 rounded-2xl bg-slate-200/70" />
                </div>
              </div>

              {/* Filter + counts box */}
              <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-100">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="min-w-[170px]">
                      <SkeletonLine className="h-3 w-10" />
                      <div className="mt-2 h-10 w-full rounded-xl bg-slate-200/70" />
                    </div>
                    <div className="min-w-[170px]">
                      <SkeletonLine className="h-3 w-16" />
                      <div className="mt-2 h-10 w-full rounded-xl bg-slate-200/70" />
                    </div>
                  </div>
                  <div className="min-w-[190px]">
                    <SkeletonLine className="h-3 w-14" />
                    <div className="mt-2 h-10 w-full rounded-xl bg-slate-200/70" />
                  </div>
                </div>
                <div className="mt-3 h-3 w-40 rounded bg-slate-200/70" />

                <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              </div>

              {/* Promo/Testimoni placeholders */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                  <SkeletonLine className="h-3 w-24" />
                  <SkeletonLine className="mt-2 h-5 w-40" />
                  <div className="mt-4 space-y-3">
                    <div className="h-20 rounded-2xl bg-slate-200/70" />
                    <div className="h-20 rounded-2xl bg-slate-200/70" />
                  </div>
                </div>
                <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                  <SkeletonLine className="h-3 w-20" />
                  <SkeletonLine className="mt-2 h-5 w-40" />
                  <div className="mt-4 space-y-3">
                    <div className="h-10 rounded-xl bg-slate-200/70" />
                    <div className="h-10 rounded-xl bg-slate-200/70" />
                    <div className="h-10 rounded-xl bg-slate-200/70" />
                  </div>
                </div>
              </div>
            </div>

            {/* SIDEBAR (lead form + stats) */}
            <aside className="hidden space-y-4 lg:block">
              <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-100">
                <div className="flex items-start gap-3">
                  <div className="h-14 w-14 rounded-2xl bg-slate-200/70" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <SkeletonLine className="h-4 w-2/3" />
                    <SkeletonLine className="h-3 w-1/2" />
                    <SkeletonLine className="h-3 w-5/6" />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <div className="h-9 w-28 rounded-full bg-slate-200/70" />
                  <div className="h-9 w-24 rounded-full bg-slate-200/70" />
                  <div className="h-9 w-28 rounded-full bg-slate-200/70" />
                </div>
              </div>

              <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-100">
                <SkeletonLine className="h-4 w-32" />
                <SkeletonLine className="mt-2 h-3 w-48" />
                <div className="mt-4 space-y-3">
                  <div className="h-10 rounded-xl bg-slate-200/70" />
                  <div className="h-10 rounded-xl bg-slate-200/70" />
                  <div className="h-10 rounded-xl bg-slate-200/70" />
                  <div className="h-10 rounded-xl bg-slate-200/70" />
                </div>
                <div className="mt-4 h-11 w-full rounded-2xl bg-slate-200/70" />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

