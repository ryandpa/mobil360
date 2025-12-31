import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">WhatsApp Clicks</h1>
        <p className="text-sm text-slate-600">Ringkasan klik WhatsApp dari halaman publik (digrup per entrypoint & unit).</p>
      </div>

      <Card className="overflow-x-auto">
        <div className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
            <div className="space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Skeleton className="h-10 w-28 rounded-xl" />
            </div>
          </div>

          <SkeletonTable
            columns={[
              { key: "entry", widthClass: "w-28" },
              { key: "unit", widthClass: "w-48" },
              { key: "clicks", widthClass: "w-16" },
              { key: "first", widthClass: "w-24" },
              { key: "last", widthClass: "w-24" },
              { key: "page", widthClass: "w-36" },
              { key: "ref", widthClass: "w-40" }
            ]}
            rows={6}
          />
        </div>
      </Card>
    </div>
  );
}

