"use client";

import { SelectHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export default function Select({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[var(--m360-primary)] focus:outline-none focus:ring-2 focus:ring-[color:var(--m360-primary)]",
        className
      )}
      {...props}
    />
  );
}
