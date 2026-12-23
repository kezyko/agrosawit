import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatTone = "neutral" | "good" | "warn" | "bad" | "info";

const TONE_COLOR: Record<StatTone, string> = {
  neutral: "var(--primary)",
  good: "var(--success)",
  warn: "var(--warning)",
  bad: "var(--destructive)",
  info: "var(--info)",
};

/** Kartu statistik gaya Venus. Sorotan gradasi kartu pertama diatur .kpi-grid di globals.css. */
export function StatCard({ title, value, sub, icon, tone = "neutral" }: { title: string; value: string; sub?: ReactNode; icon?: ReactNode; tone?: StatTone }) {
  return (
    <div className="stat-card @container flex min-w-0 items-center gap-4 rounded-card p-4 animate-fade-in-up sm:p-5" style={{ "--stat-tone": TONE_COLOR[tone] } as CSSProperties}>
      {icon ? (
        <div className={cn("stat-icon hidden h-14 w-14 shrink-0 items-center justify-center rounded-full @min-[200px]:flex", "[&_svg]:h-6 [&_svg]:w-6")}>{icon}</div>
      ) : null}
      <div className="min-w-0">
        <p className="stat-muted line-clamp-2 text-xs font-medium leading-snug sm:text-sm">{title}</p>
        <p className="mt-0.5 text-lg font-bold leading-tight tracking-tight tabular-nums sm:text-[22px]">{value}</p>
        {sub ? <p className="stat-muted mt-1 line-clamp-2 text-xs leading-snug">{sub}</p> : null}
      </div>
    </div>
  );
}
