import LeadForm from "../forms/lead-form";
import { formatDate } from "../../lib/utils";
import { getPublicSalesPromos, getPublicSalesTestimonials } from "../../lib/public-sales-cache";

export default async function SalesPromoTestimoni({
  salesId,
  salesName
}: {
  salesId: number;
  salesName: string;
}) {
  const [promos, testimonials] = await Promise.all([getPublicSalesPromos(salesId), getPublicSalesTestimonials(salesId)]);

  return (
    <section id="promo-testimoni" className="section scroll-mt-24 bg-[var(--m360-bg)] pt-8 sm:pt-16">
      <div className="container space-y-6">
        <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">Promo</p>
              <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">Promo aktif</h2>
            </div>
            <span className="text-sm text-[var(--m360-cool-grey)]">{promos.length} promo</span>
          </div>
          {promos.length === 0 ? (
            <p className="text-sm text-[var(--m360-cool-grey)]">Belum ada promo.</p>
          ) : (
            <div className="space-y-3">
              {promos.map((promo) => (
                <div
                  key={promo.id}
                  className="card space-y-1 rounded-2xl border border-[var(--m360-lavender-grey)] bg-[var(--m360-bg)]/90 px-4 py-3 hover:-translate-y-0.5 hover:shadow-md transition"
                >
                  <p className="text-sm md:text-base font-semibold text-[var(--m360-deep-black)]">{promo.title}</p>
                  <p className="text-sm text-[var(--m360-cool-grey)]">{promo.description}</p>
                  {promo.validUntil && (
                    <p className="text-xs text-[var(--m360-cool-grey)]">Berlaku hingga {formatDate(promo.validUntil)}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">Testimoni</p>
                <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">Testimoni pelanggan</h2>
              </div>
              <span className="text-sm text-[var(--m360-cool-grey)]">{testimonials.length} testimoni</span>
            </div>
            {testimonials.length === 0 ? (
              <p className="text-sm text-[var(--m360-cool-grey)]">Belum ada testimoni.</p>
            ) : (
              <div className="grid gap-3">
                {testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="card flex gap-3 rounded-2xl border border-[var(--m360-lavender-grey)] bg-[var(--m360-bg)]/90 px-4 py-3"
                  >
                    {t.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.photoUrl}
                        alt={t.customerName}
                        className="h-12 w-12 rounded-full object-cover ring-1 ring-[var(--m360-soft-silver)]"
                        width={48}
                        height={48}
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[var(--m360-lavender-grey)] ring-1 ring-[var(--m360-soft-silver)]">
                        <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-[var(--m360-cool-grey)]" aria-hidden="true">
                          <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" stroke="currentColor" strokeWidth="2" />
                          <path d="M4 20a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </div>
                    )}
                    <div className="space-y-1">
                      <p className="font-semibold text-[var(--m360-deep-black)]">{t.customerName}</p>
                      <p className="text-xs text-amber-500">{"★".repeat(t.rating)}</p>
                      <p className="text-sm text-[var(--m360-cool-grey)]">{t.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-3xl bg-white/95 p-6 shadow-[0_18px_40px_-24px_rgba(37,15,70,0.35)] ring-1 ring-[var(--m360-soft-silver)] md:p-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m360-royal-purple)]">Pesan</p>
              <h2 className="text-xl font-semibold text-[var(--m360-deep-black)]">Kirim pesan</h2>
              <p className="mt-1 text-sm text-[var(--m360-cool-grey)]">Isi form untuk dihubungi sales.</p>
            </div>
            <LeadForm salesId={salesId} source="public-testimoni-inline" />
            <p className="text-[11px] text-[var(--m360-cool-grey)]">Pesan akan dikirim ke {salesName}.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

