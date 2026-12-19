import type { Metadata } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppThemeProvider } from "@/components/admin/theme-provider";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AGROSAWIT: Pupuk NPK 12-6-32 Larut Air untuk Kelapa Sawit",
  description:
    "AGROSAWIT adalah pupuk berkualitas tinggi NPK 12-6-32 (Water Soluble Booster) berstandar SNI 2803:2012 dengan 2x penyerapan cepat untuk meningkatkan bobot TBS dan produktivitas perkebunan kelapa sawit.",
  keywords: [
    "Agrosawit",
    "pupuk kelapa sawit",
    "pupuk NPK 12-6-32",
    "water soluble fertilizer",
    "booster sawit",
    "pupuk larut air SNI",
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      // next-themes menambah kelas tema pada <html> di halaman admin
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${dmSans.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-[#E4E5DF] font-sans text-[#111210] selection:bg-[#0F6A2E] selection:text-white">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-[#111210] focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          Lewati ke konten utama
        </a>
        <AppThemeProvider>{children}</AppThemeProvider>
      </body>
    </html>
  );
}
