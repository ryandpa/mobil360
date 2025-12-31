import Card from "../../../../../../components/ui/card";
import { SkeletonTable } from "../../../../../../components/ui/skeletons";
import Skeleton from "../../../../../../components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-96" />
      </div>
      <Card className="overflow-x-auto">
        <SkeletonTable
          columns={[
            { key: "name", widthClass: "w-28" },
            { key: "email", widthClass: "w-40" },
            { key: "slug", widthClass: "w-28" },
            { key: "status", widthClass: "w-24" },
            { key: "enabled", widthClass: "w-24" },
            { key: "action", widthClass: "w-24" }
          ]}
          rows={8}
        />
      </Card>
    </div>
  );
}

