import { ReactNode } from "react";
import { cn } from "../../lib/utils";

export default function Badge({
  children,
  color = "gray",
  className
}: {
  children: ReactNode;
  color?: "gray" | "green" | "red" | "blue";
  className?: string;
}) {
  const colors: Record<string, string> = {
    gray: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
    blue: "bg-[var(--m360-bg-soft)] text-[var(--m360-primary)]"
  };

  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-medium", colors[color], className)}>
      {children}
    </span>
  );
}
