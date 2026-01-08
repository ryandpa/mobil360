"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils";

type Props = {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    minHeight?: string;
    className?: string;
};

export default function RichEditor({ value, onChange, placeholder, minHeight = "120px", className }: Props) {
    const editorRef = useRef<HTMLDivElement>(null);
    const [isFocused, setIsFocused] = useState(false);

    // Sync initial value (only once per mount or if drastically changed externally to avoid cursor jumps)
    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML !== value) {
            // Only update if empty to prevent overwriting user typing if re-renders happen fast
            if (editorRef.current.innerHTML === "" || value === "" || /* specific reset logic */ false) {
                editorRef.current.innerHTML = value;
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleInput = () => {
        if (editorRef.current) {
            const html = editorRef.current.innerHTML;
            // If empty or just <br>, return empty string
            const clean = html === "<br>" ? "" : html;
            onChange(clean);
        }
    };

    const execCommand = (command: string, value?: string) => {
        document.execCommand(command, false, value);
        if (editorRef.current) {
            editorRef.current.focus();
        }
    };

    return (
        <div
            className={cn(
                "flex flex-col rounded-lg border bg-white shadow-sm transition-all overflow-hidden",
                isFocused ? "border-[var(--m360-primary)] ring-2 ring-[var(--m360-primary)]" : "border-slate-200",
                className
            )}
        >
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 bg-slate-50 px-2 py-1.5">
                <ToolbarButton
                    label="B"
                    onClick={() => execCommand("bold")}
                    active={document.queryCommandState?.("bold")}
                    className="font-bold"
                    title="Bold"
                />
                <ToolbarButton
                    label="I"
                    onClick={() => execCommand("italic")}
                    active={document.queryCommandState?.("italic")}
                    className="italic"
                    title="Italic"
                />
                <div className="mx-1 h-4 w-px bg-slate-300" />
                <ToolbarButton
                    label="List"
                    onClick={() => execCommand("insertUnorderedList")}
                    title="Bullet List"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="8" y1="6" x2="21" y2="6"></line>
                        <line x1="8" y1="12" x2="21" y2="12"></line>
                        <line x1="8" y1="18" x2="21" y2="18"></line>
                        <path d="M3 6h.01"></path>
                        <path d="M3 12h.01"></path>
                        <path d="M3 18h.01"></path>
                    </svg>
                </ToolbarButton>
                <ToolbarButton
                    label="Num"
                    onClick={() => execCommand("insertOrderedList")}
                    title="Numbered List"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="10" y1="6" x2="21" y2="6"></line>
                        <line x1="10" y1="12" x2="21" y2="12"></line>
                        <line x1="10" y1="18" x2="21" y2="18"></line>
                        <path d="M4 6h1v4"></path>
                        <path d="M4 10h2"></path>
                        <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"></path>
                    </svg>
                </ToolbarButton>
            </div>

            {/* Editable Area */}
            <div
                ref={editorRef}
                contentEditable
                onInput={handleInput}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                className="prose prose-sm max-w-none flex-1 overflow-y-auto px-3 py-2 outline-none [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5"
                style={{ minHeight }}
                role="textbox"
                aria-multiline="true"
                aria-placeholder={placeholder}
            />

            {(!value || value === "<br>") && (
                <div
                    className="pointer-events-none absolute top-[46px] left-3.5 text-sm text-slate-400"
                    onClick={() => editorRef.current?.focus()}
                >
                    {placeholder}
                </div>
            )}
        </div>
    );
}

function ToolbarButton({
    label,
    onClick,
    active,
    className,
    children,
    title
}: {
    label: string;
    onClick: () => void;
    active?: boolean;
    className?: string;
    children?: React.ReactNode;
    title?: string;
}) {
    return (
        <button
            type="button"
            onClick={(e) => {
                e.preventDefault(); // prevent losing focus from editor
                onClick();
            }}
            title={title}
            className={cn(
                "flex h-7 w-7 items-center justify-center rounded hover:bg-slate-200 focus:outline-none",
                active ? "bg-slate-200 text-slate-900" : "text-slate-600",
                className
            )}
        >
            {children || label}
        </button>
    );
}
