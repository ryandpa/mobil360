import Link from "next/link";
import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link href="/dashboard/promos/new" className="pointer-events-none">
            <Skeleton className="h-10 w-32 rounded-xl" />
          </Link>
          <Skeleton className="h-3 w-56" />
        </div>
      </div>

      <Card className="overflow-x-auto">
        <SkeletonTable
          columns={[
            { key: "title", widthClass: "w-32", lines: 1 },
            { key: "desc", widthClass: "w-64", lines: 2 },
            { key: "until", widthClass: "w-28", lines: 1 },
            { key: "actions", widthClass: "w-24", align: "right", lines: 1 }
          ]}
          rows={8}
        />
      </Card>
    </div>
  );
}

