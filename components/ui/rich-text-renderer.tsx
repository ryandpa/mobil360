"use client";

import { cn } from "../../lib/utils";

export default function RichTextRenderer({ content, className }: { content: string | null; className?: string }) {
    if (!content) return null;

    return (
        <div
            className={cn(
                "text-sm text-slate-700 leading-relaxed",
                "[&>ul]:list-disc [&>ul]:pl-5 [&>ul]:my-2",
                "[&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:my-2",
                "[&>p]:mb-2 last:[&>p]:mb-0",
                "[&>b]:font-semibold [&>strong]:font-semibold",
                className
            )}
            dangerouslySetInnerHTML={{ __html: content }}
        />
    );
}
