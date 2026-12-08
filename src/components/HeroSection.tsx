import { ArrowRight, Droplets, Layers, Sprout } from "lucide-react";
import { AGROSAWIT } from "@/data/agrosawit";
import { MediaSlot } from "./MediaSlot";

const HIGHLIGHT_ICONS = [Sprout, Droplets, Layers];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#E4E5DF] pb-12 pt-2 sm:pb-16 sm:pt-6">
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="relative grid grid-cols-1 items-center gap-8 lg:min-h-[650px] lg:grid-cols-12 lg:gap-0">
          <div className="relative z-10 lg:col-span-6 lg:self-start lg:pt-8">
            <h1 className="font-display text-[clamp(3.5rem,8.4vw,7rem)] font-medium leading-[0.94] tracking-[-0.04em] text-[#111210]">
              Nutrisi
              <span className="block">Agrosawit</span>
            </h1>

            <p className="mt-6 max-w-[350px] text-sm leading-relaxed text-[#3D4039] sm:text-[15px]">
              Pupuk larut air NPK 12-6-32 dengan MgO, unsur mikro, dan humic
              acid untuk memaksimalkan bobot TBS sawit di lahan mineral maupun
              gambut.
            </p>

            <div className="mt-8 flex items-center gap-2.5">
              <a
                href="#mengenal-produk"
                className="inline-flex min-h-[48px] items-center rounded-full bg-[#111210] px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0F6A2E] active:bg-[#0B4F22]"
              >
                Lihat Produk
              </a>
              <a
                href="#mengenal-produk"
                aria-label="Kenali produk pupuk AGROSAWIT"
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F5A623] text-[#111210] transition-colors hover:bg-[#E09515] active:bg-[#CC8610]"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="pointer-events-none relative z-20 flex items-end justify-center lg:absolute lg:bottom-[-12px] lg:left-[48%] lg:w-[560px] lg:-translate-x-1/2">
            <div className="relative w-full max-w-[420px] lg:max-w-[560px]">
              <MediaSlot
                imageSrc={AGROSAWIT.media.heroVisual}
                videoSrc={AGROSAWIT.media.heroVideo}
                alt="Tunas kelapa sawit segar tumbuh dari tanah subur gelap"
                width={644}
                height={722}
                priority
                className="h-auto w-full object-contain"
              />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:col-span-6 lg:block lg:self-start lg:pt-8"
            style={{ position: "absolute", top: 0, left: 0, zIndex: 30 }}
          >
            <p
              className="font-display text-[clamp(3.5rem,8.4vw,7rem)] font-medium leading-[0.94] tracking-[-0.04em] text-transparent"
              style={{ WebkitTextStroke: "1.4px #111210" }}
            >
              Nutrisi
              <span className="block">Agrosawit</span>
            </p>
          </div>

          <div className="relative z-20 lg:col-span-4 lg:col-start-9 lg:pl-14">
            <div className="divide-y divide-black/12">
              {AGROSAWIT.heroHighlights.map((item, idx) => {
                const Icon = HIGHLIGHT_ICONS[idx] ?? Sprout;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-5"
                  >
                    <p className="text-sm font-medium text-[#1D1F1B]">
                      {item.title}
                    </p>
                    <Icon
                      className="h-6 w-6 shrink-0 stroke-[1.35] text-[#4E6427]"
                      aria-hidden="true"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative z-30 mt-6 flex flex-col items-start justify-between gap-6 sm:mt-2 sm:flex-row sm:items-end">
          <div className="max-w-[260px]">
            <p className="text-xs leading-relaxed text-[#42453E]">
              Dosis ekonomis 2 sampai 5 kg/ha metode kocor atau semprot untuk
              lahan mineral dan gambut.
            </p>
            <a
              href="#tentang"
              className="mt-1 inline-flex min-h-[44px] items-center text-xs font-medium text-[#4E6427] underline underline-offset-4 hover:text-[#111210]"
            >
              Pelajari Keunggulan
            </a>
          </div>

          <div className="sm:text-right">
            <p className="font-display text-2xl font-medium tracking-tight text-[#111210] sm:text-3xl">
              {AGROSAWIT.specs.sni}
            </p>
            <p className="mt-0.5 text-xs text-[#42453E]">
              No. Pendaftaran {AGROSAWIT.specs.registrationNo} • Masa Edar{" "}
              {AGROSAWIT.specs.shelfLife}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
