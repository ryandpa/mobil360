import Skeleton from "../../../components/ui/skeleton";
import { SkeletonFilterBar, SkeletonListingGrid } from "../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)] flex flex-col">
      {/* HEADER + NAV (skeleton) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[var(--m360-dark-purple)] text-white backdrop-blur">
        <div className="mx-auto w-full max-w-7xl px-4 flex items-center justify-between gap-4 py-3">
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

      <main className="flex-1">
        {/* SalesDealerPage (skeleton) */}
        <div className="bg-[linear-gradient(180deg,var(--m360-dark-purple)_0%,rgba(232,75,95,0.14)_36%,var(--m360-bg-soft)_100%)] pb-5 lg:pb-0">
          <div className="mx-auto w-full max-w-7xl px-4 py-5">
            <div className="animate-pulse space-y-6">
              {/* Desktop: profile section is #1 */}
              <section id="home" className="hidden scroll-mt-24 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 lg:block">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="min-w-0 space-y-2">
                      <Skeleton className="h-5 w-44" />
                      <Skeleton className="h-4 w-64" />
                      <Skeleton className="h-4 w-72" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-9 w-28 rounded-full" />
                    <Skeleton className="h-9 w-24 rounded-full" />
                    <Skeleton className="h-9 w-32 rounded-full" />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-3">
                  <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="mt-2 h-6 w-10" />
                  </div>
                  <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="mt-2 h-6 w-10" />
                  </div>
                  <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="mt-2 h-6 w-10" />
                  </div>
                  <div className="rounded-2xl bg-[var(--m360-bg-soft)] p-3 ring-1 ring-slate-100">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="mt-2 h-6 w-16" />
                  </div>
                </div>
              </section>

              {/* Mobile: listing first, then profile */}
              <div className="mt-4 grid gap-5 lg:hidden">
                <section id="lihat-mobil" className="scroll-mt-24 space-y-4">
                  <div className="rounded-3xl bg-white p-2 sm:p-4 ring-1 ring-slate-100">
                    <SkeletonFilterBar filters={4} />
                    <div className="mt-3 min-w-[190px]">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="mt-2 h-10 w-full rounded-xl" />
                    </div>
                    <Skeleton className="mt-4 h-3 w-40" />
                    <div className="mt-4">
                      <SkeletonListingGrid />
                    </div>
                    <div className="mt-5 flex justify-center">
                      <Skeleton className="h-11 w-40 rounded-2xl" />
                    </div>
                  </div>
                </section>

                <section id="home" className="scroll-mt-24 space-y-4">
                  <div className="rounded-3xl bg-white p-2 sm:p-4 shadow-sm ring-1 ring-slate-100">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-12 w-12 rounded-2xl" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>

                    <Skeleton className="mt-3 h-4 w-5/6" />

                    <div className="mt-4 grid gap-2">
                      <Skeleton className="h-11 w-full rounded-2xl" />
                      <Skeleton className="h-11 w-full rounded-2xl" />
                      <Skeleton className="h-11 w-full rounded-2xl" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="mt-2 h-6 w-10" />
                    </div>
                    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="mt-2 h-6 w-10" />
                    </div>
                    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="mt-2 h-6 w-10" />
                    </div>
                    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="mt-2 h-6 w-16" />
                    </div>
                  </div>
                </section>
              </div>

              {/* Desktop: listing section is #2 */}
              <div className="hidden space-y-4 lg:block">
                <section id="lihat-mobil" className="scroll-mt-24 space-y-4">
                  <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-100">
                    <SkeletonFilterBar filters={4} />
                    <div className="mt-3 min-w-[190px]">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="mt-2 h-10 w-full rounded-xl" />
                    </div>
                    <Skeleton className="mt-4 h-3 w-48" />
                    <div className="mt-4">
                      <SkeletonListingGrid />
                    </div>
                    <div className="mt-5 flex justify-center">
                      <Skeleton className="h-11 w-40 rounded-2xl" />
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>

        {/* PROMO & TESTIMONI (skeleton) */}
        <section id="promo-testimoni" className="section scroll-mt-24 bg-[var(--m360-bg)] pt-8 sm:pt-16">
          <div className="container space-y-6 animate-pulse">
            <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-6 w-36" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-20 rounded-2xl" />
                <Skeleton className="h-20 rounded-2xl" />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-44" />
                  </div>
                  <Skeleton className="h-4 w-24" />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-20 rounded-2xl" />
                  <Skeleton className="h-20 rounded-2xl" />
                </div>
              </div>

              <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-6 w-36" />
                  <Skeleton className="h-4 w-56" />
                </div>
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-10 rounded-xl" />
                  <Skeleton className="h-10 rounded-xl" />
                  <Skeleton className="h-10 rounded-xl" />
                </div>
                <Skeleton className="mt-4 h-11 w-full rounded-2xl" />
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT anchor */}
        <div id="kontak" className="h-0 scroll-mt-24" />
      </main>

      <footer className="border-t border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] py-4">
        <div className="container flex flex-col items-center justify-between gap-2 sm:flex-row animate-pulse">
          <Skeleton className="h-3 w-56" />
          <Skeleton className="h-5 w-32" />
        </div>
      </footer>
    </div>
  );
}
