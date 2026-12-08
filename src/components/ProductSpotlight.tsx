"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import {
  AGROSAWIT,
  buildWhatsAppUrl,
  hasConfiguredWhatsApp,
} from "@/data/agrosawit";

const MIN_GRID_SIZE = 4;
const MAX_GRID_SIZE = 23; // 23x23 = 529 blocks max rendered smoothly in SVG

type CalcMode = "hectares" | "bags";

function getMapScale(targetHa: number): {
  gridSize: number;
  haPerBlock: number;
  activeBlocks: number;
} {
  const safeHa = Math.max(1, targetHa);
  // Scale haPerBlock automatically for massive estates (>529 Ha) so any value renders smoothly
  let haPerBlock = 1;
  if (safeHa > 529) {
    const rawScale = safeHa / 400;
    const niceSteps = [2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
    haPerBlock =
      niceSteps.find((step) => safeHa / step <= 484) ??
      Math.ceil(rawScale / 1000) * 1000;
  }

  const neededBlocks = Math.max(1, Math.ceil(safeHa / haPerBlock));
  let gridSize = MIN_GRID_SIZE;
  if (neededBlocks <= 9) gridSize = 4;
  else if (neededBlocks <= 25) gridSize = 6;
  else if (neededBlocks <= 49) gridSize = 8;
  else if (neededBlocks <= 81) gridSize = 10;
  else if (neededBlocks <= 121) gridSize = 12;
  else if (neededBlocks <= 196) gridSize = 14;
  else if (neededBlocks <= 289) gridSize = 17;
  else if (neededBlocks <= 400) gridSize = 20;
  else gridSize = Math.min(MAX_GRID_SIZE, Math.ceil(Math.sqrt(neededBlocks)));

  const totalPlots = gridSize * gridSize;
  return {
    gridSize,
    haPerBlock,
    activeBlocks: Math.max(1, Math.min(totalPlots, neededBlocks)),
  };
}

function formatDecimalId(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return rounded.toLocaleString("id-ID", {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 1,
    maximumFractionDigits: 1,
  });
}

export function ProductSpotlight() {
  const [selectedStageId, setSelectedStageId] = useState(
    AGROSAWIT.palmStages[1].id
  );
  const [mode, setMode] = useState<CalcMode>("hectares");
  const [hectares, setHectares] = useState<number>(6);
  const [bags, setBags] = useState<number>(1);
  const [inputDraft, setInputDraft] = useState<string>("6");
  const [hoveredBlock, setHoveredBlock] = useState<number | null>(null);

  const stage =
    AGROSAWIT.palmStages.find((s) => s.id === selectedStageId) ??
    AGROSAWIT.palmStages[1];

  const isTbm = stage.id === "tbm";
  const plantUnit = isTbm ? "tunas sawit" : "pokok sawit";
  const plantUnitShort = isTbm ? "tunas" : "pokok";
  const bagWeight = AGROSAWIT.specs.netWeightKg;

  // Per-bag (10 kg) agronomy benchmarks for the selected stage
  const haPerBagMin = bagWeight / stage.maxKgPerHa;
  const haPerBagMax = bagWeight / stage.minKgPerHa;
  const treesPerBagMin = Math.round(haPerBagMin * stage.treesPerHa);
  const treesPerBagMax = Math.round(haPerBagMax * stage.treesPerHa);
  const gramsPerTreeMin = Math.round(
    (stage.minKgPerHa * 1000) / stage.treesPerHa
  );
  const gramsPerTreeMax = Math.round(
    (stage.maxKgPerHa * 1000) / stage.treesPerHa
  );

  // Derived simulation totals depending on active mode
  const effectiveHaMin = mode === "hectares" ? hectares : bags * haPerBagMin;
  const effectiveHaMax = mode === "hectares" ? hectares : bags * haPerBagMax;
  const displayHaForMap =
    mode === "hectares"
      ? hectares
      : Math.max(1, Math.round((effectiveHaMin + effectiveHaMax) / 2));

  const minTotalKg =
    mode === "hectares"
      ? Math.round(stage.minKgPerHa * hectares * 10) / 10
      : bags * bagWeight;
  const maxTotalKg =
    mode === "hectares"
      ? Math.round(stage.maxKgPerHa * hectares * 10) / 10
      : bags * bagWeight;

  const estBagsMin =
    mode === "hectares" ? Math.max(1, Math.ceil(minTotalKg / bagWeight)) : bags;
  const estBagsMax =
    mode === "hectares" ? Math.max(1, Math.ceil(maxTotalKg / bagWeight)) : bags;

  const totalTreesMin = Math.round(effectiveHaMin * stage.treesPerHa);
  const totalTreesMax = Math.round(effectiveHaMax * stage.treesPerHa);

  const { gridSize, haPerBlock, activeBlocks } = getMapScale(displayHaForMap);
  const totalGridPlots = gridSize * gridSize;
  const clampedHover =
    hoveredBlock !== null && hoveredBlock < totalGridPlots
      ? hoveredBlock
      : null;
  const previewBlocks = clampedHover !== null ? clampedHover + 1 : activeBlocks;
  const visibleBagIcons = Math.min(estBagsMax, 6);

  // Auto-zooming isometric diamond geometry filling the full 640x360 viewport
  const svgW = 640;
  const svgH = 360;
  const diamondHalfW = 304;
  const tileW = diamondHalfW / gridSize;
  const tileH = tileW * 0.51;
  const diamondH = gridSize * 2 * tileH;
  const originY = (svgH - diamondH) / 2 + tileH - 4;
  const tileGap = Math.max(0.6, tileW * 0.055);
  const activeElev = Math.max(2.6, Math.min(18, tileW * 0.28));
  const inactiveElev = Math.max(1.2, Math.min(7, tileW * 0.11));
  const isDenseGrid = gridSize >= 14;

  const hasWa = hasConfiguredWhatsApp();
  const waMessage =
    mode === "hectares"
      ? `Halo tim AGROSAWIT, saya ingin konsultasi dosis kelapa sawit:\n• Fase / Lahan: ${stage.shortLabel}\n• Luas Kebun: ${hectares.toLocaleString("id-ID")} Ha (~${totalTreesMax.toLocaleString("id-ID")} ${plantUnit})\n• Estimasi Kebutuhan: ${formatDecimalId(minTotalKg)} sampai ${formatDecimalId(maxTotalKg)} kg (${estBagsMin.toLocaleString("id-ID")} sampai ${estBagsMax.toLocaleString("id-ID")} karung @10 kg)\n• Referensi 1 Karung (10 kg): ~${treesPerBagMin.toLocaleString("id-ID")} sampai ${treesPerBagMax.toLocaleString("id-ID")} ${plantUnitShort}\n• Metode: ${stage.method}`
      : `Halo tim AGROSAWIT, saya ingin konsultasi penggunaan ${bags.toLocaleString("id-ID")} karung (@10 kg = ${(bags * bagWeight).toLocaleString("id-ID")} kg):\n• Fase / Lahan: ${stage.shortLabel}\n• Estimasi Cakupan: ${formatDecimalId(effectiveHaMin)} sampai ${formatDecimalId(effectiveHaMax)} Ha (~${totalTreesMin.toLocaleString("id-ID")} sampai ${totalTreesMax.toLocaleString("id-ID")} ${plantUnit})\n• Dosis per ${plantUnitShort}: ${gramsPerTreeMin} sampai ${gramsPerTreeMax} gram\n• Metode: ${stage.method}`;

  const switchMode = (nextMode: CalcMode) => {
    setMode(nextMode);
    setInputDraft(String(nextMode === "hectares" ? hectares : bags));
  };

  const updateHectares = (next: number) => {
    const safe = Math.max(1, Number.isNaN(next) ? 1 : Math.floor(next));
    setMode("hectares");
    setHectares(safe);
    setInputDraft(String(safe));
  };

  const updateBags = (next: number) => {
    const safe = Math.max(1, Number.isNaN(next) ? 1 : Math.floor(next));
    setMode("bags");
    setBags(safe);
    setInputDraft(String(safe));
  };

  const handleDraftChange = (raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, "");
    setInputDraft(digitsOnly);
    if (digitsOnly.length > 0) {
      const parsed = parseInt(digitsOnly, 10);
      if (parsed >= 1) {
        if (mode === "hectares") setHectares(parsed);
        else setBags(parsed);
      }
    }
  };

  const handleDraftBlur = () => {
    const parsed = parseInt(inputDraft, 10);
    const safe = Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
    if (mode === "hectares") updateHectares(safe);
    else updateBags(safe);
  };

  const handleBlockClick = (index: number) => {
    updateHectares((index + 1) * haPerBlock);
  };

  const sliderMax =
    mode === "hectares"
      ? Math.max(200, hectares)
      : Math.max(100, bags);

  const isGambut = stage.soilType === "gambut";
  const activeTopFill = isGambut ? "#2A3623" : "#243B24";
  const activeSideLeft = isGambut ? "#1B1510" : "#221D17";
  const activeSideRight = isGambut ? "#120E0A" : "#171410";

  const agronomyCards = (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      <div className="rounded-2xl border border-white/10 bg-[#1A221B] px-3 py-3 sm:px-4 sm:py-3.5">
        <p className="text-[10px] font-medium text-[#A9D16B] sm:text-[11px]">
          1 Karung (10 kg)
        </p>
        <p className="mt-1 font-display text-xs font-semibold text-white sm:text-base">
          {treesPerBagMin.toLocaleString("id-ID")} -{" "}
          {treesPerBagMax.toLocaleString("id-ID")}{" "}
          <span className="block text-[10px] font-normal text-white/80 sm:inline sm:text-xs">
            {plantUnitShort}
          </span>
        </p>
        <p className="mt-0.5 text-[10px] text-white/65 sm:text-[11px]">
          {formatDecimalId(haPerBagMin)} - {formatDecimalId(haPerBagMax)} Ha
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#1A221B] px-3 py-3 sm:px-4 sm:py-3.5">
        <p className="text-[10px] font-medium text-[#A9D16B] sm:text-[11px]">
          Per {isTbm ? "Tunas" : "Pokok"}
        </p>
        <p className="mt-1 font-display text-xs font-semibold text-white sm:text-base">
          {gramsPerTreeMin} - {gramsPerTreeMax}{" "}
          <span className="block text-[10px] font-normal text-white/80 sm:inline sm:text-xs">
            gram
          </span>
        </p>
        <p className="mt-0.5 text-[10px] text-white/65 sm:text-[11px]">
          {stage.method}
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#1A221B] px-3 py-3 sm:px-4 sm:py-3.5">
        <p className="text-[10px] font-medium text-[#A9D16B] sm:text-[11px]">
          Total Karung
        </p>
        <p className="mt-1 font-display text-xs font-semibold text-white sm:text-base">
          {estBagsMin === estBagsMax
            ? `${estBagsMin.toLocaleString("id-ID")} Karung`
            : `${estBagsMin.toLocaleString("id-ID")} - ${estBagsMax.toLocaleString("id-ID")}`}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {Array.from({ length: visibleBagIcons }).map((_, idx) => (
            <span
              key={idx}
              className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#A9D16B]/50 bg-[#0F6A2E] text-[7px] font-bold text-[#FDE08B] sm:h-4 sm:w-4 sm:text-[8px]"
              aria-hidden="true"
            >
              10
            </span>
          ))}
          {estBagsMax > visibleBagIcons && (
            <span className="text-[10px] font-semibold text-[#FDE08B] sm:text-[11px]">
              +{(estBagsMax - visibleBagIcons).toLocaleString("id-ID")}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="produk"
      className="bg-[#101511] py-16 sm:py-24"
      aria-labelledby="produk-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12 lg:gap-8">
          {/* Left (Desktop) / Sticky Compact Live Map (Mobile) */}
          <div className="sticky top-2 z-20 flex flex-col text-white lg:static lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-[22px] border border-white/12 bg-[#151B16]/95 p-3.5 shadow-xl backdrop-blur-md sm:rounded-[26px] sm:p-7 lg:bg-[#151B16] lg:shadow-none lg:backdrop-blur-none">
              {/* Map Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-[#A9D16B] sm:text-xs">
                    Peta Lahan 3D • {stage.shortLabel}
                  </p>
                  <p className="mt-0.5 font-display text-lg font-medium tracking-tight text-white sm:mt-1 sm:text-3xl">
                    {mode === "hectares"
                      ? `${hectares.toLocaleString("id-ID")} Ha`
                      : `${formatDecimalId(effectiveHaMin)} - ${formatDecimalId(effectiveHaMax)} Ha`}{" "}
                    <span className="text-xs font-normal text-white/75 sm:text-sm">
                      (
                      {totalTreesMin === totalTreesMax
                        ? `~${totalTreesMax.toLocaleString("id-ID")} ${plantUnitShort}`
                        : `~${totalTreesMin.toLocaleString("id-ID")} - ${totalTreesMax.toLocaleString("id-ID")} ${plantUnitShort}`}
                      )
                    </span>
                  </p>
                </div>
                <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80 sm:inline-flex">
                  {stage.treesPerHa} {plantUnitShort} / ha
                </span>
              </div>

              {/* Interactive Auto-Zoom 3D Isometric SVG Terrain & Palm Block Map */}
              <div className="mt-2.5 flex flex-1 flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#0C100D] px-1.5 py-2 sm:mt-4 sm:rounded-2xl sm:px-2 sm:py-2.5">
                <div className="flex flex-1 items-center justify-center">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="mx-auto h-auto max-h-[168px] w-full select-none sm:max-h-[250px] lg:max-h-none"
                    role="group"
                    aria-label={`Peta isometrik 3D interaktif kebun kelapa sawit grid ${gridSize} kali ${gridSize} dengan ${activeBlocks} blok aktif`}
                    onMouseLeave={() => setHoveredBlock(null)}
                  >
                    {/* Subtle coordinate base diamond */}
                    <polygon
                      points={`${svgW / 2},${originY - tileH - 4} ${svgW / 2 + diamondHalfW + 6},${originY - tileH + diamondH / 2} ${svgW / 2},${originY - tileH + diamondH + 6} ${svgW / 2 - diamondHalfW - 6},${originY - tileH + diamondH / 2}`}
                      fill="#111712"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1"
                    />

                    {/* Render dynamic NxN Interactive Isometric 3D Soil & Palm Blocks */}
                    {Array.from({ length: totalGridPlots }).map((_, index) => {
                      const r = Math.floor(index / gridSize);
                      const c = index % gridSize;
                      const isActive = index < activeBlocks;
                      const isPreview =
                        clampedHover !== null && index <= clampedHover;
                      const isHovered = clampedHover === index;
                      const lit = clampedHover !== null ? isPreview : isActive;

                      const cx = svgW / 2 + (c - r) * tileW;
                      const cy = originY + (c + r) * tileH;
                      const elev = lit
                        ? isHovered
                          ? activeElev * 1.22
                          : activeElev
                        : inactiveElev;

                      const hw = tileW - tileGap;
                      const hh = tileH - tileGap * 0.52;

                      const topPts = `${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}`;
                      const leftPts = `${cx - hw},${cy} ${cx},${cy + hh} ${cx},${cy + hh + elev} ${cx - hw},${cy + elev}`;
                      const rightPts = `${cx + hw},${cy} ${cx},${cy + hh} ${cx},${cy + hh + elev} ${cx + hw},${cy + elev}`;

                      const unitScale = (tileW / 42) * (isTbm ? 0.78 : 1.04);

                      return (
                        <g
                          key={index}
                          role="button"
                          tabIndex={
                            index < 36 || index === activeBlocks - 1 ? 0 : -1
                          }
                          aria-label={`Set luas kebun ke ${((index + 1) * haPerBlock).toLocaleString("id-ID")} hektar`}
                          onClick={() => handleBlockClick(index)}
                          onMouseEnter={() => setHoveredBlock(index)}
                          onFocus={() => setHoveredBlock(index)}
                          onBlur={() => setHoveredBlock(null)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleBlockClick(index);
                            }
                          }}
                          style={{
                            cursor: "pointer",
                            opacity: lit ? 1 : 0.3,
                            outline: "none",
                          }}
                        >
                          <polygon
                            points={leftPts}
                            fill={lit ? activeSideLeft : "#161916"}
                          />
                          <polygon
                            points={rightPts}
                            fill={lit ? activeSideRight : "#101310"}
                          />
                          <polygon
                            points={topPts}
                            fill={
                              isHovered
                                ? "#33512B"
                                : lit
                                  ? activeTopFill
                                  : "#171D18"
                            }
                            stroke={
                              isHovered
                                ? "#FDE08B"
                                : lit
                                  ? "rgba(169,209,107,0.42)"
                                  : "rgba(255,255,255,0.08)"
                            }
                            strokeWidth={
                              isHovered ? "1.5" : isDenseGrid ? "0.6" : "0.95"
                            }
                          />

                          {lit &&
                            (isDenseGrid ? (
                              <g
                                transform={`translate(${cx}, ${cy - 0.5}) scale(${unitScale})`}
                              >
                                <ellipse
                                  cx="0"
                                  cy="4"
                                  rx="12"
                                  ry="5.5"
                                  fill="rgba(255,255,255,0.28)"
                                />
                                <g
                                  stroke="#62B64D"
                                  strokeWidth="2.8"
                                  strokeLinecap="round"
                                >
                                  <line x1="-10" y1="-1" x2="10" y2="-1" />
                                  <line x1="-8" y1="-9" x2="8" y2="3" />
                                  <line x1="8" y1="-9" x2="-8" y2="3" />
                                </g>
                                <circle cx="0" cy="-3" r="3.4" fill="#C4EE85" />
                              </g>
                            ) : (
                              <g
                                transform={`translate(${cx}, ${cy - 2}) scale(${unitScale})`}
                              >
                                <ellipse
                                  cx="0"
                                  cy="5"
                                  rx="12.5"
                                  ry="5.8"
                                  fill="rgba(0,0,0,0.42)"
                                  stroke="rgba(255,255,255,0.45)"
                                  strokeWidth="1.15"
                                  strokeDasharray="2.2 1.8"
                                />
                                <line
                                  x1="0"
                                  y1="4"
                                  x2="0"
                                  y2="-5"
                                  stroke="#5C4A33"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                />
                                <g
                                  stroke="#62B64D"
                                  strokeWidth="2.1"
                                  strokeLinecap="round"
                                >
                                  <line x1="0" y1="-5" x2="-11" y2="-1" />
                                  <line x1="0" y1="-5" x2="11" y2="-1" />
                                  <line x1="0" y1="-5" x2="-9" y2="-10" />
                                  <line x1="0" y1="-5" x2="9" y2="-10" />
                                  <line x1="0" y1="-5" x2="0" y2="-13" />
                                  <line x1="0" y1="-5" x2="0" y2="2" />
                                </g>
                                <circle cx="0" cy="-5" r="2.8" fill="#C4EE85" />
                              </g>
                            ))}
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Interactive Map Status Bar */}
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-2 pt-2 text-[11px] text-white/75 sm:text-xs">
                  <span>
                    {clampedHover !== null
                      ? `Blok #${clampedHover + 1} • Klik pilih ${((clampedHover + 1) * haPerBlock).toLocaleString("id-ID")} Ha`
                      : `Grid ${gridSize}×${gridSize} • 1 blok = ${haPerBlock.toLocaleString("id-ID")} Ha`}
                  </span>
                  <span className="font-medium text-[#FDE08B]">
                    {previewBlocks} / {totalGridPlots} blok
                  </span>
                </div>
              </div>

              {/* Desktop Agronomy Breakdown (inside left card for equal height) */}
              <div className="mt-4 hidden lg:block">{agronomyCards}</div>
            </div>
          </div>

          {/* Right: Balanced Equal-Height Olive Simulator Card */}
          <div className="flex flex-col lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-[22px] bg-[#4E6427] p-5 text-white shadow-2xl sm:rounded-[26px] sm:p-8">
              <div>
                <h2
                  id="produk-heading"
                  className="font-display text-2xl font-medium leading-[1.18] tracking-[-0.02em] sm:text-[2.05rem]"
                >
                  Simulasi Kebun Kelapa Sawit
                </h2>

                <p className="mt-2 text-xs font-medium text-[#FDE08B] sm:mt-2.5 sm:text-sm">
                  {AGROSAWIT.specs.formula} • {stage.minKgPerHa} sampai{" "}
                  {stage.maxKgPerHa} kg/ha ({stage.method})
                </p>

                <p className="mt-2 text-xs leading-relaxed text-white/95 sm:mt-2.5 sm:text-sm">
                  {stage.note}
                </p>

                {/* Calculation Mode Switcher: By Hectares vs By Bags */}
                <div className="mt-4 sm:mt-5">
                  <div
                    className="grid grid-cols-2 rounded-full bg-black/20 p-1"
                    role="tablist"
                    aria-label="Pilih mode simulasi"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "hectares"}
                      onClick={() => switchMode("hectares")}
                      className={`min-h-[40px] rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-[#FDE08B] ${
                        mode === "hectares"
                          ? "bg-[#111210] text-white"
                          : "text-white/90 hover:text-white"
                      }`}
                    >
                      Dari Luas (Ha)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "bags"}
                      onClick={() => switchMode("bags")}
                      className={`min-h-[40px] rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-[#FDE08B] ${
                        mode === "bags"
                          ? "bg-[#111210] text-white"
                          : "text-white/90 hover:text-white"
                      }`}
                    >
                      Dari Karung (@10 kg)
                    </button>
                  </div>
                </div>

                {/* Stage Selector */}
                <div className="mt-4 sm:mt-5">
                  <p className="text-xs font-medium text-white/95">
                    Fase &amp; Kondisi Lahan Sawit
                  </p>
                  <div
                    className="mt-2 flex flex-wrap gap-2"
                    role="tablist"
                    aria-label="Pilih fase dan kondisi lahan sawit"
                  >
                    {AGROSAWIT.palmStages.map((item) => {
                      const active = item.id === stage.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedStageId(item.id)}
                          className={`min-h-[40px] rounded-full px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-[#FDE08B] ${
                            active
                              ? "bg-[#F5A623] text-[#111210]"
                              : "bg-white text-[#111210] hover:bg-[#ECECE7] active:bg-[#DADBCE]"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slider + Quick Presets */}
                <div className="mt-4 sm:mt-5">
                  <div className="flex items-center justify-between text-xs font-medium text-white/95">
                    <label htmlFor="sim-slider">
                      {mode === "hectares"
                        ? "Geser Luas Kebun"
                        : "Geser Jumlah Karung"}
                    </label>
                    <span className="font-display text-sm font-semibold text-[#FDE08B]">
                      {mode === "hectares"
                        ? `${hectares.toLocaleString("id-ID")} Ha`
                        : `${bags.toLocaleString("id-ID")} Karung (${(bags * bagWeight).toLocaleString("id-ID")} kg)`}
                    </span>
                  </div>
                  <input
                    id="sim-slider"
                    type="range"
                    min={1}
                    max={sliderMax}
                    value={mode === "hectares" ? hectares : bags}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (mode === "hectares") updateHectares(val);
                      else updateBags(val);
                    }}
                    className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-black/25 accent-[#F5A623]"
                  />

                  {/* Quick One-Tap Presets */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(mode === "hectares"
                      ? [1, 10, 50, 200, 1000]
                      : [1, 5, 20, 100, 500]
                    ).map((preset) => {
                      const active =
                        mode === "hectares"
                          ? hectares === preset
                          : bags === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            mode === "hectares"
                              ? updateHectares(preset)
                              : updateBags(preset)
                          }
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-[#FDE08B] ${
                            active
                              ? "bg-[#FDE08B] text-[#111210]"
                              : "bg-black/20 text-white/90 hover:bg-black/30"
                          }`}
                        >
                          {preset.toLocaleString("id-ID")}{" "}
                          {mode === "hectares" ? "Ha" : "Karung"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Unlimited Stepper + Summary + CTA */}
              <div className="mt-5 sm:mt-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <label
                      htmlFor="sim-stepper-input"
                      className="block text-xs font-medium text-white/95"
                    >
                      {mode === "hectares"
                        ? "Luas kebun bebas (Ha)"
                        : "Jumlah karung bebas (@10 kg)"}
                    </label>
                    <div className="mt-2 inline-flex items-center rounded-full bg-white px-1.5 py-1 text-[#111210]">
                      <button
                        type="button"
                        onClick={() =>
                          mode === "hectares"
                            ? updateHectares(hectares - 1)
                            : updateBags(bags - 1)
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/10 active:bg-black/15"
                        aria-label={
                          mode === "hectares"
                            ? "Kurangi luas kebun 1 hektar"
                            : "Kurangi 1 karung"
                        }
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <input
                        id="sim-stepper-input"
                        type="text"
                        inputMode="numeric"
                        value={inputDraft}
                        onChange={(e) => handleDraftChange(e.target.value)}
                        onBlur={handleDraftBlur}
                        aria-label={
                          mode === "hectares"
                            ? "Masukkan luas kebun dalam hektar"
                            : "Masukkan jumlah karung"
                        }
                        className="h-10 w-20 bg-transparent text-center font-display text-sm font-semibold text-[#111210]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          mode === "hectares"
                            ? updateHectares(hectares + 1)
                            : updateBags(bags + 1)
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/10 active:bg-black/15"
                        aria-label={
                          mode === "hectares"
                            ? "Tambah luas kebun 1 hektar"
                            : "Tambah 1 karung"
                        }
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-white/90">
                      {mode === "hectares" ? "Total Pupuk" : "Cakupan Kebun"}
                    </p>
                    <p className="font-display text-lg font-semibold text-[#FDE08B] sm:text-xl">
                      {mode === "hectares"
                        ? `${formatDecimalId(minTotalKg)} - ${formatDecimalId(maxTotalKg)} kg`
                        : `${formatDecimalId(effectiveHaMin)} - ${formatDecimalId(effectiveHaMax)} Ha`}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-white/20 pt-4 sm:mt-6 sm:pt-5">
                  <a
                    href={buildWhatsAppUrl(waMessage)}
                    target={hasWa ? "_blank" : undefined}
                    rel={hasWa ? "noopener noreferrer" : undefined}
                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#111210] px-8 py-3.5 text-sm font-medium text-white transition-colors hover:bg-black active:bg-[#22241F] focus-visible:outline-[#FDE08B]"
                  >
                    {hasWa ? "Konsultasi via WhatsApp" : "Ajukan Penawaran"}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Compact 3-Column Agronomy Strip (below controls, zero clutter in sticky map) */}
          <div className="lg:hidden">{agronomyCards}</div>
        </div>
      </div>
    </section>
  );
}
