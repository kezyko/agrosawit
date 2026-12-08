import { ExternalLink } from "lucide-react";
import {
  AGROSAWIT,
  WHATSAPP_GENERAL_MESSAGE,
  buildWhatsAppUrl,
} from "@/data/agrosawit";
import { BrandMark } from "./Navbar";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-[#0B0C0A] pt-16 text-white sm:pt-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <BrandMark dark />
            <nav
              aria-label="Navigasi footer"
              className="mt-8 flex flex-wrap gap-6 text-xs font-medium text-white/85"
            >
              {[
                { label: "Tentang", href: "#tentang" },
                { label: "Produk", href: "#mengenal-produk" },
                { label: "Dosis", href: "#produk" },
                { label: "Kemitraan", href: "#kemitraan" },
                { label: "FAQ", href: "#faq" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-[44px] items-center transition-colors hover:text-[#FDE08B] focus-visible:outline-[#FDE08B]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-normal text-white/75">
              Kontak WhatsApp &amp; Legalitas
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-medium text-white">
              <li>
                <a
                  href={buildWhatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1.5 text-white transition-colors hover:text-[#FDE08B] focus-visible:outline-[#FDE08B]"
                >
                  <span>WhatsApp: {AGROSAWIT.contact.phone}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-white/60" aria-hidden="true" />
                </a>
              </li>
              <li className="text-white/80">
                No. Pendaftaran {AGROSAWIT.specs.registrationNo}
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-normal text-white/75">Alamat</h3>
            <p className="mt-4 text-xs font-medium leading-relaxed text-white">
              {AGROSAWIT.contact.address}
            </p>
            <a
              href={AGROSAWIT.contact.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#A9D16B] transition-colors hover:text-[#FDE08B] focus-visible:outline-[#FDE08B]"
            >
              <span>Buka di Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Botanical Sprout Typography Wordmark Blending Seamlessly on #0B0C0A */}
        <div className="py-8 sm:py-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/footer-agrosawit-sprouts.webp"
            alt="Foto tampak atas gundukan tanah dan tunas kelapa sawit dengan lingkaran pupuk putih yang tersusun membentuk tulisan AGROSAWIT"
            width={2900}
            height={368}
            loading="lazy"
            className="mx-auto h-auto w-full select-none object-contain"
          />
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/75 sm:flex-row">
          <p>© 2026 AGROSAWIT. Seluruh hak cipta dilindungi.</p>
          <div className="flex items-center gap-6">
            <span>{AGROSAWIT.specs.sni}</span>
            <span>NPB {AGROSAWIT.specs.npb}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
