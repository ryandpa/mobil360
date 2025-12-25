import Card from "../../../../../components/ui/card";
import Skeleton from "../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-72" />
      </div>

      <Card className="space-y-4">
        <Skeleton className="h-5 w-28" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
        <Skeleton className="h-10 w-36 rounded-xl" />
      </Card>

      <Card className="overflow-x-auto">
        <SkeletonTable
          columns={[
            { key: "name", widthClass: "w-32", lines: 1 },
            { key: "email", widthClass: "w-40", lines: 1 },
            { key: "phone", widthClass: "w-24", lines: 1 },
            { key: "city", widthClass: "w-24", lines: 1 },
            { key: "slug", widthClass: "w-24", lines: 1 },
            { key: "profile", widthClass: "w-20", lines: 1 },
            { key: "plan", widthClass: "w-24", lines: 1 }
          ]}
          rows={10}
        />
      </Card>
    </div>
  );
}

