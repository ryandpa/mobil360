import { ReactNode } from "react";
import { cn } from "../../lib/utils";

export default function Card({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("card p-4 sm:p-5", className)}>{children}</div>;
}
