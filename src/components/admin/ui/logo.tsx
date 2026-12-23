import { Unbounded } from "next/font/google";
import { cn } from "@/lib/utils";

// huruf khusus wordmark, hanya dimuat untuk teks AGROSAWIT
const wordmark = Unbounded({ subsets: ["latin"], weight: ["700"], display: "swap" });

/** Logo AgroSawit dalam gaya LogoMark template. */
export function LogoMark({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-primary-500 text-white" aria-hidden>
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
          <path d="M16 5C11.2 10.2 8.2 16.4 7.5 24.5C11.3 21.8 14 17.8 15.3 12.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 5C20.8 10.2 23.8 16.4 24.5 24.5C20.7 21.8 18 17.8 16.7 12.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="11.2" r="2.2" fill="#F5A623" />
        </svg>
      </span>
      {showWordmark ? (
        <div className="min-w-0">
          <p aria-label="AGROSAWIT" className={cn(wordmark.className, "truncate text-[17px] leading-none tracking-[-0.01em]")}>
            <span className="text-heading">AGRO</span>
            <span className="bg-gradient-to-r from-primary to-[#868CFF] bg-clip-text text-transparent">SAWIT</span>
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 truncate text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            <span className="h-px w-3 bg-primary/60" aria-hidden />
            Dashboard Gudang
          </p>
        </div>
      ) : null}
    </div>
  );
}
