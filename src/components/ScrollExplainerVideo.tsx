"use client";

import { useEffect, useRef, useState } from "react";

const TOTAL_FRAMES = 63;

interface MinimalAct {
  step: string;
  label: string;
  progress: number;
  leftTitle: string;
  leftSub: string;
  rightTitle: string;
  rightSub: string;
}

const ACTS: MinimalAct[] = [
  {
    step: "01",
    label: "Butiran Inti",
    progress: 0.08,
    leftTitle: "NPK 12-6-32",
    leftSub: "Kalium 32% Booster TBS",
    rightTitle: "MgO & Unsur Mikro",
    rightSub: "B, Cu, Zn, Fe, Mo, Mn, Humic Acid",
  },
  {
    step: "02",
    label: "Larut Sempurna",
    progress: 0.36,
    leftTitle: "100% Water Soluble",
    leftSub: "Larut sempurna tanpa endapan",
    rightTitle: "2x Serapan Cepat",
    rightSub: "Lahan mineral & gambut",
  },
  {
    step: "03",
    label: "Standar Resmi",
    progress: 0.66,
    leftTitle: "SNI 2803:2012",
    leftSub: "No. Pendaftaran 01.03.2025.70",
    rightTitle: "Dosis 2–5 kg/ha",
    rightSub: "Aplikasi kocor atau semprot",
  },
  {
    step: "04",
    label: "Siap Kebun",
    progress: 0.94,
    leftTitle: "Netto 10 kg",
    leftSub: "Karung bersegel, masa edar 5 tahun",
    rightTitle: "Siap Kebun",
    rightSub: "Hemat biaya & cegah buah rontok",
  },
];

function frameUrl(index: number): string {
  const clamped = Math.max(1, Math.min(TOTAL_FRAMES, index));
  return `/media/explainer-frames/frame_${String(clamped).padStart(3, "0")}.webp`;
}

export function ScrollExplainerVideo() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const currentFrameRef = useRef<number>(1);
  const drawnFrameRef = useRef<number>(0);

  const [activeAct, setActiveAct] = useState<number>(0);
  const [canvasReady, setCanvasReady] = useState<boolean>(false);

  useEffect(() => {
    const drawBestAvailableFrame = (targetFrame: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const imgs = imagesRef.current;
      const isReady = (idx: number) => {
        const im = imgs[idx - 1];
        return Boolean(im && im.complete && im.naturalWidth > 0);
      };

      let chosen = 0;
      if (isReady(targetFrame)) {
        chosen = targetFrame;
      } else {
        for (let delta = 1; delta < TOTAL_FRAMES; delta += 1) {
          if (targetFrame - delta >= 1 && isReady(targetFrame - delta)) {
            chosen = targetFrame - delta;
            break;
          }
          if (
            targetFrame + delta <= TOTAL_FRAMES &&
            isReady(targetFrame + delta)
          ) {
            chosen = targetFrame + delta;
            break;
          }
        }
      }

      if (chosen > 0 && chosen !== drawnFrameRef.current) {
        const img = imgs[chosen - 1];
        if (img) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          drawnFrameRef.current = chosen;
          setCanvasReady(true);
        }
      }
    };

    imagesRef.current = new Array(TOTAL_FRAMES).fill(null);
    const loadOrder: number[] = [1, 16, 32, 48, 63];
    for (let i = 2; i <= TOTAL_FRAMES; i += 1) {
      if (!loadOrder.includes(i)) loadOrder.push(i);
    }

    for (const frameNum of loadOrder) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (
          frameNum === currentFrameRef.current ||
          drawnFrameRef.current === 0
        ) {
          drawBestAvailableFrame(currentFrameRef.current);
        }
      };
      img.src = frameUrl(frameNum);
      imagesRef.current[frameNum - 1] = img;
      if (img.complete && img.naturalWidth > 0) {
        drawBestAvailableFrame(currentFrameRef.current);
      }
    }

    let rafId = 0;

    // 100% native scroll-driven progress (butter-smooth both down and up on mobile & desktop)
    const updateFromScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));

      const actIdx = Math.min(
        ACTS.length - 1,
        Math.floor(progress * ACTS.length)
      );
      setActiveAct(actIdx);

      const frame = Math.max(
        1,
        Math.min(TOTAL_FRAMES, Math.round(progress * (TOTAL_FRAMES - 1)) + 1)
      );
      currentFrameRef.current = frame;
      drawBestAvailableFrame(frame);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const jumpToAct = (actIndex: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const targetY = sectionTop + ACTS[actIndex].progress * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const current = ACTS[activeAct] ?? ACTS[0];

  return (
    <section
      id="mengenal-produk"
      ref={sectionRef}
      className="relative h-[240vh] bg-[#D6CEC2] lg:h-[320vh]"
      aria-label="Proses formulasi pupuk AGROSAWIT"
    >
      <div className="sticky top-0 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#D6CEC2] pt-16 pb-6 lg:block lg:py-0">
        {/* Mobile Editorial Header (tight, flush above video) */}
        <div className="mx-auto w-full max-w-xl shrink-0 px-5 pt-2 pb-3 lg:hidden">
          <div className="flex items-baseline justify-between border-b border-black/15 pb-2.5">
            <p className="font-display text-lg font-medium tracking-tight text-[#111210]">
              {current.label}
            </p>
            <span className="font-display text-xs font-medium tracking-widest text-[#2E302A]">
              {current.step} / 04
            </span>
          </div>
        </div>

        {/* Video Frame: fills middle cleanly on mobile (zero empty beige gaps), full-bleed on desktop */}
        <div className="relative min-h-0 w-full flex-1 lg:absolute lg:inset-0 lg:h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/explainer-frames/frame_001.webp"
            alt=""
            width={1280}
            height={720}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ${
              canvasReady ? "opacity-0" : "opacity-100"
            }`}
          />
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            aria-label={`${current.leftTitle}, ${current.rightTitle}`}
            className="relative z-10 h-full w-full object-cover object-center"
          />
        </div>

        {/* Bottom Details (Mobile, flush below video) / Outer-Edge Callouts (Desktop) */}
        <div className="pointer-events-none relative z-10 mx-auto w-full max-w-[1380px] shrink-0 px-5 pt-4 sm:px-10 lg:flex lg:h-full lg:flex-col lg:justify-center lg:pt-0">
          <div className="grid grid-cols-2 gap-4 lg:flex lg:items-center lg:justify-between">
            <div className="border-t border-black/25 pt-2.5 lg:max-w-[230px]">
              <p className="font-display text-sm font-medium tracking-tight text-[#111210] sm:text-lg">
                {current.leftTitle}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-[#2E302A]">
                {current.leftSub}
              </p>
            </div>

            <div className="border-t border-black/25 pt-2.5 text-right lg:max-w-[230px]">
              <p className="font-display text-sm font-medium tracking-tight text-[#111210] sm:text-lg">
                {current.rightTitle}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-[#2E302A]">
                {current.rightSub}
              </p>
            </div>
          </div>

          {/* 4 Hairline Stage Indicators */}
          <div className="pointer-events-auto mt-3 flex justify-center gap-2 lg:absolute lg:inset-x-0 lg:bottom-5 lg:z-20 lg:mt-0">
            {ACTS.map((act, idx) => {
              const active = idx === activeAct;
              return (
                <button
                  key={act.step}
                  type="button"
                  onClick={() => jumpToAct(idx)}
                  aria-label={`Tahap ${act.step}: ${act.leftTitle}`}
                  className="flex min-h-[44px] items-center px-1"
                >
                  <span
                    className={`block h-1 rounded-full transition-all duration-200 ${
                      active ? "w-10 bg-[#111210]" : "w-5 bg-black/25 hover:bg-black/45"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
