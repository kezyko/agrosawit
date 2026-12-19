import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { num } from "@/lib/format";
import { withParams, type SearchParams } from "@/lib/params";

/** Pagination berbasis tautan (?halaman=), filter lain tetap dipertahankan. */
export function Pagination({ sp, total, page, perPage, unit = "data" }: { sp: SearchParams; total: number; page: number; perPage: number; unit?: string }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(page, pages);
  const from = total === 0 ? 0 : (current - 1) * perPage + 1;
  const to = Math.min(total, current * perPage);

  // halaman yang ditampilkan: 1, …, sekitar halaman aktif, …, terakhir
  const shown = [...new Set([1, current - 1, current, current + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  shown.forEach((n, i) => {
    if (i > 0 && n - shown[i - 1] > 1) items.push("gap");
    items.push(n);
  });

  const href = (n: number) => withParams(sp, { halaman: n === 1 ? undefined : n });
  const btn = "flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors";

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">
        Menampilkan <span className="font-semibold text-foreground">{num(from)}–{num(to)}</span> dari{" "}
        <span className="font-semibold text-foreground">{num(total)}</span> {unit}
      </p>
      {pages > 1 ? (
        <nav aria-label="Halaman" className="flex flex-wrap items-center gap-1">
          {current > 1 ? (
            <Link href={href(current - 1)} className={cn(btn, "border-border bg-card hover:border-primary/40 hover:text-primary")} aria-label="Halaman sebelumnya">
              <ChevronLeft className="h-4 w-4" />
            </Link>
          ) : (
            <span className={cn(btn, "border-border text-muted-foreground opacity-50")} aria-hidden><ChevronLeft className="h-4 w-4" /></span>
          )}
          {items.map((it, i) =>
            it === "gap" ? (
              <span key={`g${i}`} className="px-1 text-muted-foreground">…</span>
            ) : (
              <Link
                key={it}
                href={href(it)}
                aria-current={it === current ? "page" : undefined}
                className={cn(btn, it === current ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40 hover:text-primary")}
              >
                {num(it)}
              </Link>
            ),
          )}
          {current < pages ? (
            <Link href={href(current + 1)} className={cn(btn, "border-border bg-card hover:border-primary/40 hover:text-primary")} aria-label="Halaman berikutnya">
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className={cn(btn, "border-border text-muted-foreground opacity-50")} aria-hidden><ChevronRight className="h-4 w-4" /></span>
          )}
        </nav>
      ) : null}
    </div>
  );
}
