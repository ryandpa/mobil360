import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { SkeletonFilterBar, SkeletonTable } from "../../../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-4 w-72" />
      </div>

      <Card className="overflow-x-auto">
        <div className="space-y-3">
          <SkeletonFilterBar filters={2} showAction />
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-32", lines: 1 },
              { key: "contact", widthClass: "w-40", lines: 2 },
              { key: "interest", widthClass: "w-32", lines: 1 },
              { key: "source", widthClass: "w-20", lines: 1 },
              { key: "status", widthClass: "w-28", lines: 1 },
              { key: "last", widthClass: "w-24", lines: 1 },
              { key: "created", widthClass: "w-28", lines: 1 },
              { key: "action", widthClass: "w-20", lines: 1 }
            ]}
            rows={10}
          />
        </div>
      </Card>
    </div>
  );
}

