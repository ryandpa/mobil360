import { cn } from "../../lib/utils";

export default function PageLoader({
  message = "Memuat...",
  className
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-[60vh] w-full items-center justify-center", className)}>
      <div className="flex flex-col items-center gap-3" role="status" aria-label={message}>
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-slate-200 border-t-[var(--m360-primary)]" />
        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>
    </div>
  );
}
