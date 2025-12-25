import Skeleton from "../../../components/ui/skeleton";
import { SkeletonKPIWidgets } from "../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--m360-bg-soft)]">
      {/* Topbar skeleton */}
      <div className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-xl" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        {/* Sidebar skeleton */}
        <aside className="hidden w-64 border-r border-slate-100 bg-white md:block">
          <div className="space-y-3 px-4 py-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
        </aside>

        <main className="flex-1 px-4 py-6 lg:px-8">
          <div className="space-y-6">
            <div className="space-y-2">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-4 w-72" />
            </div>
            <SkeletonKPIWidgets count={4} />
            <div className="card p-4 sm:p-5">
              <Skeleton className="h-5 w-40" />
              <div className="mt-4 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="mt-2 h-3 w-48" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
