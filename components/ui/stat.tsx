import { ReactNode } from "react";
import { cn } from "../../lib/utils";

export default function Stat({
  label,
  value,
  icon,
  className
}: {
  label: string;
  value: string | number;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card flex items-center gap-3 p-4", className)}>
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--m360-bg-soft)] text-[var(--m360-primary)]">
        {icon ?? "•"}
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-xl font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
