// Diadaptasi dari GradientCard DropX Admin (DataDropX, https://datadropx.net)
import { cn } from "@/lib/utils";

export type GradientVariant = "primary" | "olive" | "gold" | "danger" | "info";

export function GradientCard({
  title,
  value,
  sub,
  icon,
  variant = "primary",
  className,
}: {
  title: string;
  value: string;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: GradientVariant;
  className?: string;
}) {
  return (
    <div className={cn(`gradient-${variant} relative overflow-hidden rounded-xl p-5 text-white shadow-card animate-fade-in-up`, className)}>
      <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" aria-hidden />
      <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-white/5" aria-hidden />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-white/85">{title}</p>
          {icon ? <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15">{icon}</div> : null}
        </div>
        <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
        {sub ? <p className="mt-1.5 text-xs text-white/80">{sub}</p> : null}
      </div>
    </div>
  );
}
