import Link from "next/link";
import Card from "../../../../../../../components/ui/card";
import Skeleton from "../../../../../../../components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Link href="/dashboard/sales" className="pointer-events-none">
          <Skeleton className="h-4 w-44" />
        </Link>
      </div>

      <Card className="space-y-2">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-3 w-80" />
      </Card>

      <Card>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>
          <Skeleton className="h-10 w-40 rounded-xl" />
        </div>
      </Card>
    </div>
  );
}

