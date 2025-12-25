import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-3 w-56" />
        </div>
      </div>

      <Card className="overflow-x-auto">
        <SkeletonTable
          columns={[
            { key: "name", widthClass: "w-40", lines: 1 },
            { key: "brand", widthClass: "w-28", lines: 1 },
            { key: "year", widthClass: "w-14", lines: 1 },
            { key: "price", widthClass: "w-24", lines: 1 },
            { key: "trans", widthClass: "w-20", lines: 1 },
            { key: "status", widthClass: "w-20", lines: 1 },
            { key: "actions", widthClass: "w-24", align: "right", lines: 1 }
          ]}
          rows={10}
        />
      </Card>
    </div>
  );
}

