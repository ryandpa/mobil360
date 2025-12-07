import type { Metadata } from "next";
import { ReactNode } from "react";
import "../styles/globals.css";
import Providers from "../components/layout/providers";

export const metadata: Metadata = {
  title: "Mobil360 | Platform Sales Mobil Indonesia",
  description: "Profil sales, katalog mobil, promo, testimoni, dan lead tanpa fitur kredit."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-slate-50">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
