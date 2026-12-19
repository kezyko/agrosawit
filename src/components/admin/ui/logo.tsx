import { cn } from "@/lib/utils";

/** Logo AgroSawit dalam gaya LogoMark template. */
export function LogoMark({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
          <path d="M16 5C11.2 10.2 8.2 16.4 7.5 24.5C11.3 21.8 14 17.8 15.3 12.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 5C20.8 10.2 23.8 16.4 24.5 24.5C20.7 21.8 18 17.8 16.7 12.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="11.2" r="2.2" fill="#F5A623" />
        </svg>
      </span>
      {showWordmark ? (
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-none tracking-[0.08em] text-foreground">AGROSAWIT</p>
          <p className="mt-1 truncate text-2xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Dashboard Gudang</p>
        </div>
      ) : null}
    </div>
  );
}
