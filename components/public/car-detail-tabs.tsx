"use client";

import { useMemo, useState } from "react";
import { cn } from "../../lib/utils";
import RichTextRenderer from "../ui/rich-text-renderer";
import Accordion from "../ui/accordion";

type SpecRow = { label: string; value: string };
export type SpecSection = { title: string; items: SpecRow[] };
export type EquipmentSection = { title: string; items: SpecRow[] };

type TabKey = "notes" | "specs" | "equipments";

export default function CarDetailTabs({
  sellerNotes,
  specs,
  equipments
}: {
  sellerNotes: string | null;
  specs: SpecSection[];
  equipments: EquipmentSection[];
}) {
  const initialTab: TabKey = useMemo(() => {
    if (sellerNotes && sellerNotes.trim()) return "notes";
    if (specs.length) return "specs";
    if (equipments.length) return "equipments";
    return "notes";
  }, [sellerNotes, specs.length, equipments.length]);

  const [tab, setTab] = useState<TabKey>(initialTab);

  const tabs: Array<{ key: TabKey; label: string; enabled: boolean }> = [
    { key: "notes", label: "Catatan", enabled: Boolean(sellerNotes && sellerNotes.trim()) },
    { key: "specs", label: "Spesifikasi", enabled: specs.length > 0 },
    { key: "equipments", label: "Kelengkapan", enabled: equipments.length > 0 }
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-xl px-2 py-2 text-sm font-semibold transition",
              tab === t.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-700 hover:bg-white/70"
            )}
            aria-current={tab === t.key ? "page" : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-100">
        {tab === "notes" ? (
          sellerNotes && sellerNotes.trim() ? (
            <RichTextRenderer content={sellerNotes} />
          ) : (
            <p className="text-sm text-slate-600">Belum ada catatan.</p>
          )
        ) : null}

        {tab === "specs" ? (
          specs.length ? (
            <div className="space-y-4">
              {specs.map((sec) => (
                <Accordion key={sec.title} title={sec.title}>
                  <div className="overflow-hidden rounded-xl ring-1 ring-slate-100">
                    <table className="min-w-full text-sm">
                      <tbody>
                        {sec.items.map((row, idx) => (
                          <tr key={`${row.label}-${idx}`} className="border-t border-slate-100 first:border-t-0">
                            <td className="w-1/2 px-3 py-2 font-medium text-slate-700">{row.label}</td>
                            <td className="px-3 py-2 text-slate-900">{row.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Accordion>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">Belum ada spesifikasi.</p>
          )
        ) : null}

        {tab === "equipments" ? (
          equipments.length ? (
            <div className="space-y-4">
              {equipments.map((sec) => (
                <Accordion key={sec.title} title={sec.title}>
                  <div className="overflow-hidden rounded-xl ring-1 ring-slate-100">
                    <table className="min-w-full text-sm">
                      <tbody>
                        {sec.items.map((row, idx) => (
                          <tr key={`${row.label}-${idx}`} className="border-t border-slate-100 first:border-t-0">
                            <td className="w-1/2 px-3 py-2 font-medium text-slate-700">{row.label}</td>
                            <td className="px-3 py-2 text-slate-900">{row.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Accordion>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">Belum ada kelengkapan.</p>
          )
        ) : null}
      </div>
    </div>
  );
}
