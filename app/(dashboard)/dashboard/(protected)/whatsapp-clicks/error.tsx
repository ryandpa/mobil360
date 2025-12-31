"use client";

import DashboardRouteErrorCard from "../../../../../components/dashboard/route-error";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <DashboardRouteErrorCard title="WhatsApp Clicks bermasalah" error={error} reset={reset} />;
}

