"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AGROSAWIT } from "@/data/agrosawit";

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id="faq"
      className="bg-[#E4E5DF] py-20 sm:py-28"
      aria-labelledby="faq-heading"
    >
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <div className="text-center">
          <h2
            id="faq-heading"
            className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-medium tracking-[-0.025em] text-[#111210]"
          >
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="mt-3.5 text-sm leading-relaxed text-[#42453E]">
            Informasi cepat mengenai formula NPK 12-6-32, cara aplikasi larut
            air, lahan gambut dan mineral, serta legalitas SNI.
          </p>
        </div>

        <div className="mt-12 space-y-3.5">
          {AGROSAWIT.faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div
                key={item.question}
                className={`rounded-2xl border transition-colors ${
                  isOpen
                    ? "border-[#4E6427] bg-[#E8E9E3]"
                    : "border-black/10 bg-[#ECECE7]/60 hover:bg-[#ECECE7]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex min-h-[60px] w-full items-center justify-between gap-4 rounded-2xl px-6 py-5 text-left"
                >
                  <span className="font-display text-sm font-medium text-[#111210] sm:text-base">
                    {item.question}
                  </span>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-[#111210]"
                    aria-hidden="true"
                  >
                    {isOpen ? (
                      <Minus className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    className="px-6 pb-6 text-sm leading-relaxed text-[#42453E]"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
