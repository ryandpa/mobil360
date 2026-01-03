import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions - MobilHub"
};

export default function TermsPage() {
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
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Terms &amp; Conditions - MobilHub</h1>
            <p className="text-sm text-[var(--m360-cool-grey)]">Terakhir diperbarui: 03 Januari 2026</p>
          </header>

          <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
            Dengan menggunakan layanan MobilHub, Anda menyetujui syarat dan ketentuan berikut:
          </p>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">1. Layanan</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              MobilHub adalah platform digital yang menyediakan profil sales mobil untuk menampilkan katalog, promo, dan menerima leads ke
              WhatsApp. MobilHub tidak menjual kendaraan dan tidak terlibat dalam transaksi jual beli mobil.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">2. Tanggung Jawab Pengguna</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">Pengguna bertanggung jawab penuh atas:</p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>Informasi kendaraan yang ditampilkan</li>
              <li>Harga, promo, dan ketersediaan mobil</li>
              <li>Seluruh komunikasi dan transaksi dengan pembeli</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">3. Pembatasan Tanggung Jawab</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">MobilHub tidak bertanggung jawab atas:</p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>Kerugian finansial</li>
              <li>Penipuan atau sengketa</li>
              <li>Kesalahan informasi yang ditampilkan oleh sales</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">4. Langganan &amp; Pembayaran</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              <li>Beberapa fitur memerlukan langganan berbayar</li>
              <li>MobilHub berhak menonaktifkan akun jika terjadi pelanggaran atau pembayaran tidak diselesaikan</li>
              <li>Kebijakan refund mengikuti ketentuan yang berlaku</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">5. Penonaktifan Akun</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              MobilHub berhak menonaktifkan akun atau menghapus konten jika ditemukan pelanggaran atau penyalahgunaan layanan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">6. Perubahan Ketentuan</h2>
            <p className="text-sm leading-relaxed text-[var(--m360-cool-grey)]">
              MobilHub dapat memperbarui syarat dan ketentuan sewaktu-waktu. Perubahan akan diberlakukan setelah dipublikasikan di platform.
            </p>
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
