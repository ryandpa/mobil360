import Link from "next/link";
import { ReactNode } from "react";
import { cn } from "../../lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

export default function LinkButton({
  href,
  children,
  className,
  variant = "secondary",
  target,
  rel
}: {
  href: string;
  children: ReactNode;
  className?: string;
  variant?: Variant;
  target?: string;
  rel?: string;
}) {
  const variants: Record<Variant, string> = {
    primary: "bg-[var(--m360-primary)] text-white hover:opacity-90",
    secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200",
    ghost: "bg-transparent text-slate-800 hover:bg-slate-100",
    danger: "bg-red-600 text-white hover:bg-red-700"
  };

  return (
    <Link
      href={href as any}
      target={target}
      rel={rel}
      className={cn(
        "inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--m360-primary)]",
        variants[variant],
        className
      )}
    >
      {children}
    </Link>
  );
}

