"use client";

import { useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { AGROSAWIT, buildWhatsAppUrl, hasConfiguredWhatsApp } from "@/data/agrosawit";

export function PartnershipSection() {
  const [inquiryType, setInquiryType] = useState("Kemitraan Distributor / Toko");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [region, setRegion] = useState("");
  const [volume, setVolume] = useState("10 sampai 50 Karung (@10 kg)");
  const [notes, setNotes] = useState("");
  const [summaryText, setSummaryText] = useState("");
  const [copied, setCopied] = useState(false);

  const hasWa = hasConfiguredWhatsApp();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const lines = [
      "Halo Tim AGROSAWIT,",
      "",
      `Saya ingin mengajukan *${inquiryType}* melalui website resmi AGROSAWIT dengan data berikut:`,
      "",
      "*DETAIL PENGAJUAN*",
      `• *Jenis Pengajuan:* ${inquiryType}`,
      `• *Nama Lengkap:* ${name.trim()}`,
      `• *Toko / Koperasi / Kebun:* ${company.trim()}`,
      `• *Kabupaten & Provinsi:* ${region.trim()}`,
      `• *Estimasi Kebutuhan:* ${volume}`,
    ];

    if (notes.trim()) {
      lines.push(`• *Catatan:* ${notes.trim()}`);
    }

    lines.push(
      "",
      "Mohon informasi lebih lanjut terkait harga, ketersediaan stok, dan proses pengiriman. Terima kasih."
    );

    const message = lines.join("\n");
    setSummaryText(message);
    setCopied(false);

    if (hasWa) {
      window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
    }
  };

  const handleCopySummary = async () => {
    if (!summaryText) return;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="kemitraan"
      className="border-b border-black/8 bg-[#D8D9D1] py-20 sm:py-28"
      aria-labelledby="kemitraan-heading"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left Column: Structured Editorial Pitch */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <h2
                id="kemitraan-heading"
                className="font-display text-[clamp(2rem,4vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#111210]"
              >
                Kemitraan Distributor &amp; Kebun
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#42453E]">
                Terbuka bagi distributor pupuk, toko saprotan, koperasi sawit,
                dan pengelola perkebunan skala besar di seluruh Indonesia.
              </p>
            </div>

            <dl className="mt-8 divide-y divide-black/12 border-y border-black/12 text-sm">
              <div className="flex items-baseline justify-between gap-4 py-4">
                <dt className="font-medium text-[#111210]">Legalitas</dt>
                <dd className="text-right text-xs text-[#42453E]">
                  {AGROSAWIT.specs.sni} • {AGROSAWIT.specs.registrationNo}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-4">
                <dt className="font-medium text-[#111210]">Kecocokan Lahan</dt>
                <dd className="text-right text-xs text-[#42453E]">
                  Lahan mineral &amp; lahan gambut
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-4">
                <dt className="font-medium text-[#111210]">Kemasan</dt>
                <dd className="text-right text-xs text-[#42453E]">
                  Karung {AGROSAWIT.specs.netWeightKg} kg • Masa edar{" "}
                  {AGROSAWIT.specs.shelfLife}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Column: Crisp Aligned Form Panel */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="flex h-full flex-col justify-between rounded-[24px] border border-black/10 bg-[#ECECE7] p-6 sm:p-8"
            >
              <div>
                <h3 className="font-display text-lg font-medium text-[#111210]">
                  Ajukan Penawaran atau Kemitraan
                </h3>
                <p className="mt-1 text-xs text-[#42453E]">
                  Lengkapi data berikut untuk mengirim pengajuan langsung ke
                  WhatsApp resmi tim {AGROSAWIT.brandName}.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="partner-type"
                      className="block text-xs font-medium text-[#22241F]"
                    >
                      Jenis pengajuan
                    </label>
                    <select
                      id="partner-type"
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-[#111210] focus:border-[#0F6A2E]"
                    >
                      <option value="Kemitraan Distributor / Toko">
                        Kemitraan Distributor / Toko
                      </option>
                      <option value="Pembelian Skala Kebun">
                        Pembelian Skala Kebun
                      </option>
                      <option value="Permintaan Demplot / Uji Coba">
                        Permintaan Demplot / Uji Coba
                      </option>
                      <option value="Penawaran Harga Produk">
                        Penawaran Harga Produk
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="partner-name"
                      className="block text-xs font-medium text-[#22241F]"
                    >
                      Nama lengkap
                    </label>
                    <input
                      id="partner-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama lengkap Anda"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-[#111210] placeholder:text-[#666960] focus:border-[#0F6A2E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="partner-company"
                      className="block text-xs font-medium text-[#22241F]"
                    >
                      Toko / Koperasi / Kebun
                    </label>
                    <input
                      id="partner-company"
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Nama toko, koperasi, atau kebun"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-[#111210] placeholder:text-[#666960] focus:border-[#0F6A2E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="partner-region"
                      className="block text-xs font-medium text-[#22241F]"
                    >
                      Kabupaten &amp; provinsi
                    </label>
                    <input
                      id="partner-region"
                      type="text"
                      required
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="Contoh: Pekanbaru, Riau"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-[#111210] placeholder:text-[#666960] focus:border-[#0F6A2E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="partner-volume"
                      className="block text-xs font-medium text-[#22241F]"
                    >
                      Estimasi kebutuhan
                    </label>
                    <select
                      id="partner-volume"
                      value={volume}
                      onChange={(e) => setVolume(e.target.value)}
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-[#111210] focus:border-[#0F6A2E]"
                    >
                      <option value="1 sampai 10 Karung (@10 kg)">
                        1 sampai 10 Karung (@10 kg)
                      </option>
                      <option value="10 sampai 50 Karung (@10 kg)">
                        10 sampai 50 Karung (@10 kg)
                      </option>
                      <option value="50 sampai 200 Karung (@10 kg)">
                        50 sampai 200 Karung (@10 kg)
                      </option>
                      <option value="200+ Karung / Skala Distributor">
                        200+ Karung / Skala Distributor
                      </option>
                      <option value="Kebutuhan Demplot / Uji Coba">
                        Kebutuhan Demplot / Uji Coba
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="partner-notes"
                      className="block text-xs font-medium text-[#22241F]"
                    >
                      Catatan tambahan (opsional)
                    </label>
                    <input
                      id="partner-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Luas kebun, lahan mineral/gambut, dll."
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm text-[#111210] placeholder:text-[#666960] focus:border-[#0F6A2E]"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-black/10 pt-5 sm:flex-row sm:items-center">
                <p className="text-xs text-[#42453E]">
                  Respon cepat tim agronomi &amp; distribusi.
                </p>
                <button
                  type="submit"
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#111210] px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0F6A2E] active:bg-[#0B4F22] sm:w-auto"
                >
                  {hasWa
                    ? "Kirim via WhatsApp"
                    : "Siapkan Ringkasan Pengajuan"}
                </button>
              </div>

              {summaryText && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-5 rounded-2xl border border-[#0F6A2E]/30 bg-[#EBF2E8] p-4 text-xs text-[#111210]"
                >
                  <p className="font-semibold text-[#0F6A2E]">
                    {hasWa
                      ? "Format pengajuan sudah dibuka di WhatsApp resmi AGROSAWIT."
                      : "Ringkasan pengajuan siap dikirim."}
                  </p>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#22241F]">
                    {summaryText}
                  </pre>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hasWa && (
                      <a
                        href={buildWhatsAppUrl(summaryText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F6A2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B5324]"
                      >
                        <span>Buka WhatsApp</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F6A2E]/35 bg-white px-4 py-2 text-xs font-semibold text-[#0F6A2E] transition-colors hover:bg-[#0F6A2E] hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copied ? "Format Tersalin" : "Salin Format"}</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
