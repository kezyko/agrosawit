"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import {
  AGROSAWIT,
  WHATSAPP_GENERAL_MESSAGE,
  buildWhatsAppUrl,
  hasConfiguredWhatsApp,
} from "@/data/agrosawit";

const NAV_LINKS = [
  { label: "Tentang", href: "#tentang" },
  { label: "Produk", href: "#mengenal-produk" },
  { label: "Dosis", href: "#produk" },
  { label: "Kemitraan", href: "#kemitraan" },
  { label: "FAQ", href: "#faq" },
];

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
          dark ? "bg-white text-[#0B0C0A]" : "bg-[#111210] text-[#E4E5DF]"
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
          <path
            d="M16 5C11.2 10.2 8.2 16.4 7.5 24.5C11.3 21.8 14 17.8 15.3 12.6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16 5C20.8 10.2 23.8 16.4 24.5 24.5C20.7 21.8 18 17.8 16.7 12.6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.6 20.5H20.4"
            stroke="#0F6A2E"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="16" cy="11.2" r="2" fill="#F5A623" />
        </svg>
      </span>
      <span
        className={`font-display text-[15px] font-semibold tracking-[0.16em] ${
          dark ? "text-white" : "text-[#111210]"
        }`}
      >
        {AGROSAWIT.brandName}
      </span>
    </span>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastScrollY = useRef(0);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);

      if (open) {
        setHidden(false);
      } else if (y > 100 && y > lastScrollY.current + 6) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6 || y <= 40) {
        setHidden(false);
      }

      lastScrollY.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const hasWa = hasConfiguredWhatsApp();
  const ctaHref = hasWa
    ? buildWhatsAppUrl(WHATSAPP_GENERAL_MESSAGE)
    : "#kemitraan";

  return (
    <header
      className={`sticky top-0 z-50 transition-transform duration-300 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div
        className={`w-full transition-colors duration-200 ${
          scrolled
            ? "border-b border-black/8 bg-[#E4E5DF]/92 backdrop-blur-md"
            : "bg-[#E4E5DF]"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a
            href="#"
            className="inline-flex min-h-[44px] items-center rounded-xl pr-2"
          >
            <BrandMark />
          </a>

          <nav
            className="hidden items-center gap-7 md:flex"
            aria-label="Navigasi utama"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-2 py-2.5 text-sm font-medium text-[#22241F] transition-colors hover:text-[#0F6A2E] active:text-[#0B4F22]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden min-h-[44px] items-center rounded-full px-3 text-xs font-semibold tracking-wide text-[#111210] transition-colors hover:text-[#0F6A2E] sm:inline-flex"
            >
              Masuk
            </Link>
            <a
              href={ctaHref}
              target={hasWa ? "_blank" : undefined}
              rel={hasWa ? "noopener noreferrer" : undefined}
              className="hidden min-h-[44px] items-center rounded-full bg-[#111210] px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#0F6A2E] active:bg-[#0B4F22] sm:inline-flex"
            >
              {hasWa ? "Konsultasi WA" : "Hubungi Kami"}
            </a>

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-black/15 bg-[#ECECE7] px-4 text-xs font-semibold text-[#111210] transition-colors hover:bg-white active:bg-[#DADBCE] md:hidden"
              aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
            >
              {open ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{open ? "Tutup" : "Menu"}</span>
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Navigasi mobile"
          className="border-b border-black/10 bg-[#E4E5DF] px-5 pb-6 pt-3 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-[#111210] transition-colors hover:bg-black/5 active:bg-black/10"
              >
                {item.label}
              </a>
            ))}
            <a
              href={ctaHref}
              target={hasWa ? "_blank" : undefined}
              rel={hasWa ? "noopener noreferrer" : undefined}
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#111210] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F6A2E]"
            >
              {hasWa ? "Konsultasi via WhatsApp" : "Ajukan Konsultasi & Kemitraan"}
            </a>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-black/15 px-5 py-3 text-sm font-semibold text-[#111210] transition-colors hover:bg-black/5"
            >
              Masuk ke dashboard gudang
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
