"use client";

import { useMemo, useState } from "react";
import LeadForm from "../forms/lead-form";
import WhatsAppTrackedLink from "./whatsapp-tracked-link";
import { normalizePhoneToWaDigits } from "../../lib/phone";

export default function CarDetailStickyBar({
  salesId,
  salesName,
  salesWhatsapp,
  salesPhone,
  carId,
  carInterest
}: {
  salesId: number;
  salesName: string;
  salesWhatsapp: string | null;
  salesPhone: string | null;
  carId: number;
  carInterest: string;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [prefillNonce, setPrefillNonce] = useState(0);
  const [prefill, setPrefill] = useState<{ carInterest?: string; message?: string } | null>(null);

  const waDigits = useMemo(() => normalizePhoneToWaDigits(salesWhatsapp), [salesWhatsapp]);
  const waHref = useMemo(() => {
    if (!waDigits) return null;
    const text = `Halo ${salesName}, saya tertarik dengan ${carInterest}.`;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
  }, [carInterest, salesName, waDigits]);

  const callHref = useMemo(() => {
    if (!salesPhone) return null;
    return `tel:${salesPhone}`;
  }, [salesPhone]);

  const openMessage = () => {
    setPrefill({ carInterest, message: `Halo ${salesName}, saya tertarik dengan ${carInterest}.` });
    setPrefillNonce((n) => n + 1);
    setDrawerOpen(true);
  };

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2">
          {waHref && (
            <WhatsAppTrackedLink
              salesId={salesId}
              carId={carId}
              entrypoint="CAR_DETAIL_STICKY"
              waUrl={waHref}
              className="flex-1 rounded-2xl bg-[#25D366] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#1EBE5D]"
            >
              WhatsApp
            </WhatsAppTrackedLink>
          )}
          {callHref && (
            <a
              href={callHref}
              className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
            >
              Telepon
            </a>
          )}
          <button
            type="button"
            onClick={openMessage}
            className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
          >
            Pesan
          </button>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Tutup"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-3xl bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Kirim pesan ke {salesName}</p>
                <p className="text-xs text-slate-500">Sales akan menghubungi Anda secepatnya.</p>
              </div>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                onClick={() => setDrawerOpen(false)}
              >
                Tutup
              </button>
            </div>

            <div className="mt-4">
              <LeadForm salesId={salesId} source="car-detail-drawer" prefill={prefill} prefillNonce={prefillNonce} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

