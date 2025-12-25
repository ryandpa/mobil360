import Card from "../../../../../../components/ui/card";
import Skeleton from "../../../../../../components/ui/skeleton";
import { SkeletonTable } from "../../../../../../components/ui/skeletons";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-72" />
      </div>

      <Card className="overflow-x-auto">
        <SkeletonTable
          columns={[
            { key: "name", widthClass: "w-32", lines: 1 },
            { key: "email", widthClass: "w-40", lines: 1 },
            { key: "wa", widthClass: "w-28", lines: 1 },
            { key: "city", widthClass: "w-24", lines: 1 },
            { key: "plan", widthClass: "w-20", lines: 1 },
            { key: "date", widthClass: "w-24", lines: 1 },
            { key: "action", widthClass: "w-16", lines: 1 }
          ]}
          rows={10}
        />
      </Card>
    </div>
  );
}

