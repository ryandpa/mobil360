import { cn } from "../../lib/utils";

export default function PromoBadge({
  label,
  shimmer = false,
  className
}: {
  label?: string | null;
  shimmer?: boolean;
  className?: string;
}) {
  const text = label?.trim() || "PROMO";
  return (
    <span
      className={cn(
        "pointer-events-none inline-flex items-center rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-sm",
        shimmer ? "m360-promo-badge-shimmer" : null,
        className
      )}
    >
      {text}
    </span>
  );
}

