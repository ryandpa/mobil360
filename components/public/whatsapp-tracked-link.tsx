"use client";

import { type ReactNode } from "react";
import { trackWhatsAppClick } from "../../lib/track-whatsapp";
import { cn } from "../../lib/utils";

export default function WhatsAppTrackedLink({
  salesId,
  carId,
  entrypoint,
  waUrl,
  className,
  children
}: {
  salesId: number;
  carId?: number | string | null;
  entrypoint: string;
  waUrl: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={waUrl}
      className={cn(className)}
      onClick={(e) => {
        const opened = trackWhatsAppClick({ salesId, carId, entrypoint, waUrl });
        if (opened) e.preventDefault();
      }}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}
