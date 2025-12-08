import type { Metadata } from "next";
import { ReactNode } from "react";
import "../styles/globals.css";
import Providers from "../components/layout/providers";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Mobil360 | Platform Sales Mobil Indonesia",
  description: "Profil sales, katalog mobil, promo, testimoni, dan lead tanpa fitur kredit."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}');
              `}
            </Script>
          </>
        )}
      </head>
      <body className="bg-slate-50">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
