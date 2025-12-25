import Skeleton from "../../../components/ui/skeleton";
import { SkeletonFilterBar, SkeletonListingGrid } from "../../../components/ui/skeletons";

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
                  <Skeleton className="h-14 w-14 rounded-2xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-3 w-5/6" />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Skeleton className="h-10 rounded-2xl" />
                  <Skeleton className="h-10 rounded-2xl" />
                  <Skeleton className="h-10 rounded-2xl" />
                </div>
              </div>

              {/* Filter + counts box */}
              <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-100">
                <SkeletonFilterBar filters={3} />
                <Skeleton className="mt-3 h-3 w-40" />
                <div className="mt-4">
                  <SkeletonListingGrid />
                </div>
              </div>

              {/* Promo/Testimoni placeholders */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="mt-2 h-5 w-40" />
                  <div className="mt-4 space-y-3">
                    <Skeleton className="h-20 rounded-2xl" />
                    <Skeleton className="h-20 rounded-2xl" />
                  </div>
                </div>
                <div className="rounded-3xl bg-white/95 p-6 ring-1 ring-[var(--m360-soft-silver)] md:p-7">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="mt-2 h-5 w-40" />
                  <div className="mt-4 space-y-3">
                    <Skeleton className="h-10 rounded-xl" />
                    <Skeleton className="h-10 rounded-xl" />
                    <Skeleton className="h-10 rounded-xl" />
                  </div>
                </div>
              </div>
            </div>

            {/* SIDEBAR (lead form + stats) */}
            <aside className="hidden space-y-4 lg:block">
              <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-100">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-14 w-14 rounded-2xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-3 w-5/6" />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Skeleton className="h-9 w-28 rounded-full" />
                  <Skeleton className="h-9 w-24 rounded-full" />
                  <Skeleton className="h-9 w-28 rounded-full" />
                </div>
              </div>

              <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-100">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-2 h-3 w-48" />
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-10 rounded-xl" />
                  <Skeleton className="h-10 rounded-xl" />
                  <Skeleton className="h-10 rounded-xl" />
                  <Skeleton className="h-10 rounded-xl" />
                </div>
                <Skeleton className="mt-4 h-11 w-full rounded-2xl" />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
