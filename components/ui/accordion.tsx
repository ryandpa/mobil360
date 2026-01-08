"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "../../lib/utils";

interface AccordionProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
    className?: string;
}

export default function Accordion({ title, children, defaultOpen = false, className }: AccordionProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const contentRef = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState<string | number>(defaultOpen ? "auto" : 0);

    useEffect(() => {
        if (isOpen) {
            const scrollHeight = contentRef.current?.scrollHeight;
            setHeight(scrollHeight ? `${scrollHeight}px` : "auto");
        } else {
            setHeight(0);
        }
    }, [isOpen, children]);

    return (
        <div className={cn("overflow-hidden rounded-xl border border-slate-200 bg-white", className)}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100"
                aria-expanded={isOpen}
            >
                <span className="text-sm font-semibold text-slate-900">{title}</span>
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className={cn("h-4 w-4 text-slate-500 transition-transform duration-200", isOpen && "rotate-180")}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
            </button>
            <div
                style={{ height }}
                className="transition-[height] duration-300 ease-in-out"
            >
                <div ref={contentRef} className="p-4 border-t border-slate-100">
                    {children}
                </div>
            </div>
        </div>
    );
}
