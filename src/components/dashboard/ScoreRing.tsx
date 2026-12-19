import { cn } from "@/lib/utils";

const TONE = { HIJAU: "text-success", KUNING: "text-warning", MERAH: "text-destructive" } as const;

/** Cincin skor 0–100; warna mengikuti status, angka di tengah. */
export function ScoreRing({ score, status, size = 96, label }: { score: number; status: keyof typeof TONE; size?: number; label?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          className={cn(TONE[status], "transition-[stroke-dasharray] duration-700")}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-bold tabular-nums leading-none" style={{ fontSize: size * 0.26 }}>
          {pct.toLocaleString("id-ID", { maximumFractionDigits: 1 })}
        </span>
        {label ? <span className="mt-0.5 text-2xs text-muted-foreground">{label}</span> : null}
      </div>
    </div>
  );
}
