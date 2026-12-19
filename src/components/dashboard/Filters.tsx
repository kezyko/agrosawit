"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Kartu filter: form GET yang terkirim otomatis saat pilihan berubah.
 * Halaman kembali ke 1 karena ?halaman tidak ikut terkirim.
 */
export function FilterForm({ children, hidden, resetHref, active = 0 }: { children: ReactNode; hidden?: Record<string, string | undefined>; resetHref?: string; active?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  // di HP filter dilipat agar kartu dan tabel langsung terlihat; di layar lebar selalu terbuka
  const [open, setOpen] = useState(false);
  return (
    <form
      method="get"
      className="mb-4 rounded-xl border border-border bg-card p-3 shadow-card sm:mb-6 sm:p-4"
      onSubmit={(e) => {
        // kirim hanya isian yang terisi agar URL tetap ringkas
        e.preventDefault();
        const q = new URLSearchParams();
        for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && v.trim() !== "") q.set(k, v.trim());
        const qs = q.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
      }}
      onChange={(e) => {
        // kolom teks dikirim lewat Enter, sisanya langsung
        if ((e.target as HTMLElement).getAttribute("type") !== "search") e.currentTarget.requestSubmit();
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="isi-filter"
          className="-m-1 flex min-h-9 flex-1 items-center gap-2 rounded-lg p-1 text-left text-sm font-semibold sm:pointer-events-none"
        >
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" aria-hidden />
          Filter
          {active > 0 ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-2xs font-semibold text-primary">{active} aktif</span> : null}
          <ChevronDown className={cn("ml-auto h-4 w-4 text-muted-foreground transition-transform sm:hidden", open && "rotate-180")} aria-hidden />
        </button>
        {resetHref && active > 0 ? (
          <Link href={resetHref} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset
          </Link>
        ) : null}
      </div>
      {hidden
        ? Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))
        : null}
      <div id="isi-filter" className={cn("mt-3 grid-cols-2 gap-3 sm:grid lg:grid-cols-4 xl:grid-cols-6", open ? "grid" : "hidden")}>
        {children}
      </div>
    </form>
  );
}

/** Kolom pencarian teks dalam filter; dikirim dengan Enter. */
export function SearchField({ defaultValue, placeholder, label = "Cari" }: { defaultValue?: string; placeholder: string; label?: string }) {
  return (
    <div className="col-span-2">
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
