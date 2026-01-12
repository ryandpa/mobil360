"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils";

export type FilterOption = {
    value: string;
    label: string;
    count?: number;
    disabled?: boolean;
};

interface CustomFilterDropdownProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: FilterOption[];
    className?: string;
    placeholder?: string;
}

export default function CustomFilterDropdown({
    label,
    value,
    onChange,
    options,
    className,
    placeholder = "Semua",
    showAllOption = true
}: CustomFilterDropdownProps & { showAllOption?: boolean }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedOption = options.find((o) => o.value === value);
    const displayLabel = value === "all" ? placeholder : selectedOption?.label || placeholder;

    // Handle click outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    const handleSelect = (val: string) => {
        onChange(val);
        setIsOpen(false);
    };

    return (
        <div className={cn("relative", className)} ref={containerRef}>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">{label}</label>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[var(--m360-primary)] focus:outline-none focus:ring-2 focus:ring-[color:var(--m360-primary)] hover:bg-slate-50 transition-colors"
            >
                <span className="truncate">{displayLabel}</span>
                <svg
                    className={cn("h-4 w-4 text-slate-400 transition-transform", isOpen && "rotate-180")}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isOpen && (
                <div className="absolute left-0 top-full z-50 mt-1 w-full min-w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-black/5 max-h-[300px] overflow-y-auto">
                    <div className="py-1">

                        {showAllOption && (
                            <button
                                type="button"
                                onClick={() => handleSelect("all")}
                                className={cn(
                                    "w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center justify-between group",
                                    value === "all" ? "bg-slate-50 font-medium text-[var(--m360-primary)]" : "text-slate-700"
                                )}
                            >
                                <span>{placeholder}</span>
                                {value === "all" && (
                                    <svg className="h-4 w-4 text-[var(--m360-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                )}
                            </button>
                        )}
                        {options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                disabled={option.disabled}
                                onClick={() => handleSelect(option.value)}
                                className={cn(
                                    "w-full text-left px-3 py-2 text-sm flex items-center justify-between group transition-colors",
                                    option.disabled ? "opacity-50 cursor-not-allowed bg-slate-50" : "hover:bg-slate-50 cursor-pointer",
                                    value === option.value ? "bg-slate-50 font-medium text-[var(--m360-primary)]" : "text-slate-700"
                                )}
                            >
                                <span className="truncate mr-2">{option.label}</span>
                                {typeof option.count === "number" && option.count > 0 ? (
                                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white shadow-sm shrink-0">
                                        {option.count}
                                    </span>
                                ) : null}
                            </button>
                        ))}
                    </div>
                </div>
            )
            }
        </div >
    );
}
