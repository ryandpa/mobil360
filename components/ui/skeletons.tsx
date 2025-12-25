import Skeleton from "./skeleton";
import { cn } from "../../lib/utils";

export function SkeletonFilterBar({
  className,
  filters = 3,
  showAction = false
}: {
  className?: string;
  filters?: number;
  showAction?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-3 md:flex-row md:items-end md:justify-between", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {Array.from({ length: filters }).map((_, i) => (
          <div key={i} className="min-w-[170px]">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-2 h-10 w-full rounded-xl" />
          </div>
        ))}
      </div>
      {showAction ? <Skeleton className="h-10 w-28 rounded-xl" /> : null}
    </div>
  );
}

export function SkeletonListingCard() {
  return (
    <div className="card flex h-full flex-col gap-3">
      <div className="block space-y-2 px-1 py-1">
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <div className="space-y-0.5 px-3 py-2 sm:px-4 sm:py-3">
          <Skeleton className="h-4 w-5/6 sm:h-6" />
          <Skeleton className="h-3 w-2/3 sm:h-4" />
        </div>
      </div>

      <div className="flex-1 space-y-1 px-3 py-2 sm:px-4 sm:py-3">
        <Skeleton className="hidden h-3 w-40 sm:block" />
        <Skeleton className="h-4 w-1/2 sm:h-5" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-20" />
      </div>

      <div className="mt-auto px-3 pb-3 sm:px-4 sm:pb-4">
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-9 w-full rounded-xl" />
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonListingGrid({ className }: { className?: string }) {
  const cards = Array.from({ length: 12 }).map((_, i) => {
    const visibility =
      i < 6 ? "" : i < 8 ? "hidden md:block" : "hidden lg:block";
    return (
      <div key={i} className={visibility}>
        <SkeletonListingCard />
      </div>
    );
  });

  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3", className)}>{cards}</div>;
}

export function SkeletonKPIWidgets({
  count = 4,
  className
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card flex items-center gap-3 p-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-12" />
          </div>
        </div>
      ))}
    </div>
  );
}

export type SkeletonTableColumn = {
  key: string;
  widthClass: string;
  align?: "left" | "right" | "center";
  hasAvatar?: boolean;
  lines?: number;
};

export function SkeletonTable({
  columns,
  rows = 10
}: {
  columns: SkeletonTableColumn[];
  rows?: number;
}) {
  const alignClass = (align?: SkeletonTableColumn["align"]) => {
    if (align === "right") return "text-right";
    if (align === "center") return "text-center";
    return "text-left";
  };

  return (
    <table className="min-w-full text-sm">
      <thead>
        <tr className="text-left text-slate-600">
          {columns.map((c) => (
            <th key={c.key} className={cn("px-3 py-2", alignClass(c.align))}>
              <Skeleton className={cn("h-3", c.widthClass)} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <tr key={rowIdx} className="border-t border-slate-100">
            {columns.map((c) => (
              <td key={c.key} className={cn("px-3 py-2", alignClass(c.align))}>
                <div className={cn("flex items-center gap-2", c.align === "right" ? "justify-end" : "")}>
                  {c.hasAvatar ? <Skeleton className="h-8 w-8 rounded-lg" /> : null}
                  <div className="space-y-2">
                    {Array.from({ length: c.lines ?? 1 }).map((__, lineIdx) => (
                      <Skeleton
                        key={lineIdx}
                        className={cn("h-3", lineIdx === 0 ? c.widthClass : "w-24")}
                      />
                    ))}
                  </div>
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
