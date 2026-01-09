export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--m360-bg-soft)] text-[var(--m360-deep-black)] flex flex-col overflow-x-hidden">
      <header className="border-b border-white/10 bg-[var(--m360-dark-purple)] text-white sticky top-0 z-30 backdrop-blur">
        <div className="container flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <a href="/" className="hover:opacity-90 transition" aria-label="MobilHub">
              <img src="/img/logo-white-mobilhub-new.png" alt="MobilHub" className="h-5 w-auto" />
            </a>
            <span className="hidden h-6 w-px bg-white/20 sm:inline-block" />
            <span className="hidden text-[11px] text-white/70 sm:inline">Digital Showroom Resmi</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-white/10 sm:hidden" aria-hidden="true" />
          <div className="hidden h-5 w-56 rounded bg-white/10 sm:block" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1">
        <section className="py-10 pb-28 lg:pb-10">
          <div className="container min-w-0">
            <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 animate-pulse">
              {/* Row A: header + gallery */}
              <div className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 lg:col-span-2">
                <div className="p-6">
                  <div className="h-3 w-20 rounded bg-slate-200/70" />
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="h-8 w-[70%] max-w-full rounded bg-slate-200/70" />
                      <div className="h-8 w-[45%] max-w-full rounded bg-slate-200/70" />
                    </div>
                    <div className="hidden sm:block">
                      <div className="h-10 w-28 rounded-xl bg-slate-200/70" />
                    </div>
                  </div>
                  <div className="mt-3 h-6 w-[55%] max-w-full rounded bg-slate-200/70" />
                  <div className="mt-3 h-4 w-[40%] max-w-full rounded bg-slate-200/70" />
                </div>

                <div className="px-6 pb-6">
                  {/* Mobile: slider skeleton */}
                  <div className="w-full min-w-0 space-y-2 lg:hidden">
                    <div className="aspect-video w-full overflow-hidden rounded-xl bg-slate-200/70 ring-1 ring-slate-100" />
                    <div className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <div key={idx} className="h-16 w-16 shrink-0 rounded-lg bg-slate-200/70 ring-1 ring-slate-100" />
                      ))}
                    </div>
                  </div>

                  {/* Desktop: grid skeleton */}
                  <div className="hidden flex-col gap-3 lg:flex lg:flex-row lg:items-stretch">
                    <div className="relative w-full overflow-hidden rounded-xl bg-slate-200 aspect-video lg:flex-1" />
                    <div className="w-full h-full lg:flex-1">
                      <div className="grid grid-cols-2 gap-3 h-full">
                        {Array.from({ length: 4 }).map((_, idx) => (
                          <div key={idx} className="relative w-full overflow-hidden rounded-xl bg-slate-200 aspect-video" />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row B: main content */}
              <div className="w-full max-w-full min-w-0 space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 lg:col-start-1">
                {/* Quick specs scroller skeleton */}
                <div className="relative min-w-0">
                  <div className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div key={idx} className="shrink-0 min-w-[170px] rounded-2xl bg-[var(--m360-bg-soft)] px-3 py-2.5 ring-1 ring-slate-100">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-xl bg-white ring-1 ring-slate-200" />
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="h-3 w-16 rounded bg-slate-200/70" />
                            <div className="h-4 w-24 rounded bg-slate-200/70" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* About skeleton */}
                <div className="space-y-2">
                  <div className="h-5 w-40 rounded bg-slate-200/70" />
                  <div className="space-y-2">
                    <div className="h-4 w-full rounded bg-slate-200/70" />
                    <div className="h-4 w-11/12 rounded bg-slate-200/70" />
                    <div className="h-4 w-10/12 rounded bg-slate-200/70" />
                  </div>
                </div>

                {/* Tabs skeleton */}
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="h-9 w-32 rounded-xl bg-slate-200/70" />
                    <div className="h-9 w-28 rounded-xl bg-slate-200/70" />
                    <div className="h-9 w-28 rounded-xl bg-slate-200/70" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 w-full rounded bg-slate-200/70" />
                    <div className="h-4 w-10/12 rounded bg-slate-200/70" />
                    <div className="h-4 w-9/12 rounded bg-slate-200/70" />
                  </div>
                </div>

                {/* Mobile share placeholder */}
                <div className="sm:hidden">
                  <div className="h-11 w-full rounded-xl bg-slate-200/70" />
                </div>
              </div>

              {/* Sidebar skeleton */}
              <div className="w-full max-w-full min-w-0 lg:col-start-2">
                <div className="space-y-4">
                  <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-slate-200/70" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-4 w-40 max-w-full rounded bg-slate-200/70" />
                        <div className="h-3 w-24 max-w-full rounded bg-slate-200/70" />
                        <div className="h-3 w-32 max-w-full rounded bg-slate-200/70" />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <div className="h-10 flex-1 rounded-lg bg-slate-200/70" />
                      <div className="h-10 flex-1 rounded-lg bg-slate-200/70" />
                    </div>
                    <div className="h-3 w-44 rounded bg-slate-200/70" />
                    <div className="h-3 w-40 rounded bg-slate-200/70" />
                  </div>

                  <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
                    <div className="h-4 w-52 max-w-full rounded bg-slate-200/70" />
                    <div className="mt-3 space-y-2">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className="flex min-w-0 items-center gap-3 rounded-xl p-2">
                          <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-200/70" />
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="h-4 w-full rounded bg-slate-200/70" />
                            <div className="h-3 w-24 rounded bg-slate-200/70" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <div className="h-11 flex-1 rounded-2xl bg-slate-200/70" />
            <div className="h-11 w-24 rounded-2xl bg-slate-200/70" />
            <div className="h-11 w-24 rounded-2xl bg-slate-200/70" />
          </div>
        </div>
      </main>
    </div>
  );
}
