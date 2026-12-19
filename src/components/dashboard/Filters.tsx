"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { cn } from "@/lib/utils";

/**
 * Kartu filter: form GET yang terkirim otomatis saat pilihan berubah.
 * Halaman kembali ke 1 karena ?halaman tidak ikut terkirim.
 */
export function FilterForm({ children, hidden, resetHref, active = 0 }: { children: ReactNode; hidden?: Record<string, string | undefined>; resetHref?: string; active?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <form
      method="get"
      className="mb-6 rounded-xl border border-border bg-card p-4 shadow-card"
      onSubmit={(e) => {
        // kirim hanya isian yang terisi agar URL tetap ringkas
        e.preventDefault();
        const q = new URLSearchParams();
        for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && v.trim() !== "") q.set(k, v.trim());
        const qs = q.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
      }}
      onChange={(e) => {
        // kolom teks dikirim lewat Enter/tombol, sisanya langsung
        if ((e.target as HTMLElement).getAttribute("type") !== "search") e.currentTarget.requestSubmit();
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" aria-hidden />
          Filter
          {active > 0 ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-2xs font-semibold text-primary">{active} aktif</span> : null}
        </p>
        {resetHref && active > 0 ? (
          <Link href={resetHref} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset filter
          </Link>
        ) : null}
      </div>
      {hidden
        ? Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))
        : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">{children}</div>
      <button type="submit" className={cn(buttonVariants({ size: "sm" }), "mt-3 sm:hidden")}>Terapkan</button>
    </form>
  );
}

/** Kolom pencarian teks dalam filter; dikirim dengan Enter. */
export function SearchField({ defaultValue, placeholder, label = "Cari" }: { defaultValue?: string; placeholder: string; label?: string }) {
  return (
    <div className="sm:col-span-2">
      <label htmlFor="f-q" className="mb-1.5 block text-sm font-medium leading-none">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="f-q"
          type="search"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm shadow-card placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      </div>
    </div>
  );
}
