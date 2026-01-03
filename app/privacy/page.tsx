import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy - MobilHub"
};

export default function PrivacyPage() {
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
        <article className="mx-auto min-w-0 max-w-4xl space-y-5 sm:space-y-6">
          <header className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Privacy Policy - MobilHub</h1>
            <p className="text-sm text-[var(--m360-cool-grey)]">Terakhir diperbarui: 03 Januari 2026</p>
          </header>

          <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
            MobilHub berkomitmen untuk menjaga privasi dan keamanan data pengguna.
          </p>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Data yang Dikumpulkan</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">MobilHub dapat mengumpulkan data berupa:</p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>Nama</li>
              <li>Nomor WhatsApp</li>
              <li>Alamat email</li>
              <li>Informasi kendaraan</li>
              <li>Aktivitas penggunaan platform</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Penggunaan Data</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">Data digunakan untuk:</p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>Menyediakan dan mengelola layanan MobilHub</li>
              <li>Menghubungkan calon pembeli dengan sales</li>
              <li>Peningkatan kualitas layanan</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Perlindungan Data</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>MobilHub tidak menjual data pengguna ke pihak ketiga</li>
              <li>Data disimpan dengan standar keamanan yang wajar dan sesuai praktik industri</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Pihak Ketiga</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              MobilHub dapat menggunakan layanan pihak ketiga (seperti hosting atau analitik) untuk operasional, tanpa menyalahgunakan data
              pribadi pengguna.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Hak Pengguna</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">Pengguna berhak untuk:</p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>Memperbarui data pribadi</li>
              <li>Meminta penghapusan akun</li>
              <li>Menghubungi MobilHub terkait privasi data</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Kontak</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              Untuk pertanyaan terkait privasi dan data, silakan hubungi:
            </p>
            <p className="text-sm font-semibold leading-7 text-[var(--m360-deep-black)] break-words">ryzens.dev@gmail.com</p>
          </section>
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
