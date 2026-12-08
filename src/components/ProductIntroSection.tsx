"use client";

import { useState } from "react";
import { AGROSAWIT } from "@/data/agrosawit";

const BAG_VIEWS = [
  {
    id: "3d",
    label: "Sudut 3D",
    src: AGROSAWIT.media.productBag,
    width: 324,
    height: 542,
    alt: "Karung AGROSAWIT NPK 12-6-32 Netto 10 kg tampak 3D perspektif",
  },
  {
    id: "front",
    label: "Tampak Depan",
    src: AGROSAWIT.media.productBagFront,
    width: 384,
    height: 532,
    alt: "Karung AGROSAWIT NPK 12-6-32 Netto 10 kg tampak depan",
  },
  {
    id: "back",
    label: "Tampak Belakang",
    src: AGROSAWIT.media.productBagBack,
    width: 374,
    height: 530,
    alt: "Karung AGROSAWIT NPK 12-6-32 tampak belakang memuat keunggulan dan tabel dosis",
  },
] as const;

export function ProductIntroSection() {
  const [viewId, setViewId] = useState<(typeof BAG_VIEWS)[number]["id"]>("3d");
  const currentView =
    BAG_VIEWS.find((v) => v.id === viewId) ?? BAG_VIEWS[0];

  return (
    <section
      id="mengenal-produk"
      className="bg-[#E4E5DF] py-20 sm:py-28"
      aria-labelledby="intro-produk-heading"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Clean Studio Stage for the Real AGROSAWIT 10 kg Bag */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="flex w-full items-center justify-center rounded-[28px] bg-[#ECECE7] px-8 py-12">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentView.src}
                alt={currentView.alt}
                width={currentView.width}
                height={currentView.height}
                loading="lazy"
                className="h-[340px] w-auto object-contain drop-shadow-[0_22px_28px_rgba(17,18,16,0.18)] sm:h-[400px]"
              />
            </div>

            <div
              className="mt-5 flex flex-wrap justify-center gap-2"
              role="tablist"
              aria-label="Sudut pandang kemasan AGROSAWIT"
            >
              {BAG_VIEWS.map((view) => {
                const active = view.id === currentView.id;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setViewId(view.id)}
                    className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#111210] text-white"
                        : "bg-[#ECECE7] text-[#22241F] hover:bg-white"
                    }`}
                  >
                    {view.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Clear Editorial Product Breakdown */}
          <div className="lg:col-span-7">
            <h2
              id="intro-produk-heading"
              className="font-display text-[clamp(2rem,4.2vw,3rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#111210]"
            >
              Mengenal Pupuk AGROSAWIT 10 kg
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#42453E] sm:text-base">
              Pupuk majemuk kristal larut air ({AGROSAWIT.specs.formula}) yang
              diformulasikan khusus sebagai booster buah kelapa sawit.{" "}
              {AGROSAWIT.specs.soilCompatibility}, praktis untuk metode kocor
              maupun semprot dengan daya serap 2x lebih cepat.
            </p>

            {/* NPK Macro Row */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-y border-black/12 py-6">
              <div>
                <p className="font-display text-3xl font-medium text-[#111210] sm:text-4xl">
                  {AGROSAWIT.specs.nitrogen}%
                </p>
                <p className="mt-1 text-xs font-semibold text-[#111210]">
                  Nitrogen (N)
                </p>
                <p className="mt-0.5 text-xs text-[#42453E]">
                  Kesehatan daun &amp; pelepah
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-medium text-[#111210] sm:text-4xl">
                  {AGROSAWIT.specs.phosphorus}%
                </p>
                <p className="mt-1 text-xs font-semibold text-[#111210]">
                  Fosfor (P)
                </p>
                <p className="mt-0.5 text-xs text-[#42453E]">
                  Penguatan sistem akar
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-medium text-[#0F6A2E] sm:text-4xl">
                  {AGROSAWIT.specs.potassium}%
                </p>
                <p className="mt-1 text-xs font-semibold text-[#0F6A2E]">
                  Kalium (K)
                </p>
                <p className="mt-0.5 text-xs text-[#42453E]">
                  Booster bobot &amp; kepadatan TBS
                </p>
              </div>
            </div>

            {/* Supplementary Nutrients List */}
            <dl className="mt-6 space-y-3.5 text-sm">
              {AGROSAWIT.specs.extraNutrients.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-0.5 sm:flex-row sm:gap-3"
                >
                  <dt className="shrink-0 font-semibold text-[#111210] sm:w-48">
                    {item.label}
                  </dt>
                  <dd className="text-[#42453E]">{item.detail}</dd>
                </div>
              ))}
            </dl>

            {/* Official Legal Strip */}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-black/10 pt-5 text-xs text-[#42453E]">
              <span className="font-semibold text-[#111210]">
                {AGROSAWIT.specs.sni} ({AGROSAWIT.specs.lsp})
              </span>
              <span>No. Pendaftaran {AGROSAWIT.specs.registrationNo}</span>
              <span>NPB {AGROSAWIT.specs.npb}</span>
              <span>Masa Edar {AGROSAWIT.specs.shelfLife}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
