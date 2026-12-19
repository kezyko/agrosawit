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
    <div className={cn(`gradient-${variant} relative min-w-0 overflow-hidden rounded-xl p-3.5 text-white sm:p-5 shadow-card animate-fade-in-up`, className)}>
      <div className="absolute -right-3 -top-3 h-14 w-14 rounded-full bg-white/10 sm:h-20 sm:w-20" aria-hidden />
      <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-white/5" aria-hidden />
      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-2xs font-medium leading-snug text-white/85 sm:text-xs">{title}</p>
          {icon ? <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/15 sm:h-8 sm:w-8 [&_svg]:h-3.5 [&_svg]:w-3.5 sm:[&_svg]:h-4 sm:[&_svg]:w-4">{icon}</div> : null}
        </div>
        <p className="mt-1.5 truncate text-lg font-bold tabular-nums sm:mt-2 sm:text-2xl">{value}</p>
        {sub ? <p className="mt-1 line-clamp-2 text-2xs leading-snug text-white/80 sm:mt-1.5 sm:text-xs">{sub}</p> : null}
      </div>
    </div>
  );
}
