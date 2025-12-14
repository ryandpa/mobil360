"use client";

import { TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export default function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[var(--m360-primary)] focus:outline-none focus:ring-2 focus:ring-[color:var(--m360-primary)]",
        className
      )}
      {...props}
    />
  );
}
