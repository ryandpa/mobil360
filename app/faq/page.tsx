import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ - MobilHub"
};

const faqItems = [
  {
    q: "Apa itu MobilHub?",
    a: (
      <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
        MobilHub adalah platform profil sales mobil profesional untuk menampilkan katalog mobil, promo, menerima leads, dan mengarahkan calon
        pembeli langsung ke WhatsApp untuk mempercepat closing.
      </p>
    )
  },
  {
    q: "Apakah MobilHub menjual mobil atau dealer resmi?",
    a: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">Bukan.</p>
        <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
          MobilHub adalah platform untuk sales mobil. MobilHub bukan dealer, showroom, atau penjual kendaraan.
        </p>
      </div>
    )
  },
  {
    q: "Leads masuk ke mana?",
    a: (
      <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
        Semua leads diarahkan langsung ke WhatsApp sales, tanpa perantara, sehingga komunikasi lebih cepat dan peluang closing lebih tinggi.
      </p>
    )
  },
  {
    q: "Apa bedanya paket Growth, Business, dan Enterprise?",
    a: (
      <div className="space-y-3">
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
          <li>Growth: Untuk sales yang ingin mulai tampil profesional dan menerima leads.</li>
          <li>Business: Untuk sales yang membutuhkan fitur lebih lengkap.</li>
          <li>Enterprise: Untuk kebutuhan tim atau skala besar.</li>
        </ul>
        <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">Detail fitur dapat dilihat di halaman harga MobilHub.</p>
      </div>
    )
  },
  {
    q: "Apakah saya perlu website sendiri?",
    a: (
      <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
        Tidak. Profil MobilHub Anda sudah bisa digunakan sebagai halaman personal dan siap dibagikan ke WhatsApp maupun media sosial.
      </p>
    )
  },
  {
    q: "Apakah MobilHub mengambil komisi dari penjualan?",
    a: <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">Tidak. MobilHub tidak mengambil komisi dari transaksi penjualan mobil.</p>
  },
  {
    q: "Apa yang terjadi jika langganan saya berakhir?",
    a: (
      <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
        Jika langganan berakhir, profil dapat dinonaktifkan sementara. Data tidak langsung dihapus dan dapat diaktifkan kembali saat berlangganan
        ulang.
      </p>
    )
  }
] as const;

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-[var(--m360-bg)] text-[var(--m360-deep-black)]">
      <header className="border-b border-white/10 bg-[var(--m360-dark-purple)] text-white">
        <div className="container flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="text-lg font-semibold text-white">
            MobilHub
          </Link>
          <nav className="flex min-w-0 flex-wrap gap-4 text-sm text-white/85">
            <Link href="/faq" className="hover:text-[var(--m360-electric-violet)]">
              FAQ
            </Link>
            <Link href="/terms" className="hover:text-[var(--m360-electric-violet)]">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[var(--m360-electric-violet)]">
              Privacy
            </Link>
          </nav>
        </div>
      </header>

      <main className="container min-w-0 py-8 sm:py-12">
        <article className="mx-auto min-w-0 max-w-4xl space-y-4 sm:space-y-6">
          <header className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">FAQ - MobilHub</h1>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              Jawaban cepat untuk pertanyaan yang paling sering ditanyakan tentang MobilHub.
            </p>
          </header>

          <div className="space-y-3">
            {faqItems.map((item, idx) => {
              const contentId = `faq-content-${idx}`;
              return (
                <details
                  key={item.q}
                  name="mobilhub-faq"
                  className="group rounded-2xl border border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] px-4 py-3 shadow-sm"
                >
                  <summary
                    aria-controls={contentId}
                    className="flex list-none items-center justify-between gap-3 cursor-pointer select-none"
                  >
                    <span className="min-w-0 text-sm font-semibold text-[var(--m360-deep-black)]">{item.q}</span>
                    <span className="shrink-0 rounded-full bg-[var(--m360-bg-soft)] p-2 text-[var(--m360-royal-purple)] transition-colors group-open:bg-[rgba(232,75,95,0.12)] group-open:text-[var(--m360-electric-violet)]">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4 transition-transform duration-200 group-open:rotate-180"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </summary>

                  <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out group-open:grid-rows-[1fr]">
                    <div id={contentId} className="min-w-0 overflow-hidden pt-3">
                      {item.a}
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        </article>
      </main>

      <footer className="border-t border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] py-6">
        <div className="container flex min-w-0 flex-col gap-2 text-sm text-[var(--m360-cool-grey)] sm:flex-row sm:items-center sm:justify-between">
          <span>
            {"\u00A9"} {new Date().getFullYear()} MobilHub. Semua hak cipta dilindungi.
          </span>
          <div className="flex min-w-0 flex-wrap gap-4">
            <Link href="/faq" className="font-semibold text-[var(--m360-royal-purple)] hover:text-[var(--m360-electric-violet)]">
              FAQ
            </Link>
            <Link href="/terms" className="font-semibold text-[var(--m360-royal-purple)] hover:text-[var(--m360-electric-violet)]">
              Terms
            </Link>
            <Link href="/privacy" className="font-semibold text-[var(--m360-royal-purple)] hover:text-[var(--m360-electric-violet)]">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
