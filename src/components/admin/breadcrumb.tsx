"use client";
// Diadaptasi dari breadcrumb DropX Admin (DataDropX, https://datadropx.net)

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { ROUTE_LABEL } from "./navigation";

// segmen yang punya halaman sendiri; sisanya (mis. "penalti", "gudang") hanya label
const LINKABLE = /^\/dashboard\/(stok|stok-po|produk-po|mutasi|opname|setoran|target|peringkat|pengaturan|pengguna|hak-akses)(\/\d+)?$/;

export function Breadcrumb() {
  const segments = usePathname().split("/").filter(Boolean).slice(1);
  if (segments.length === 0) return null;

  const crumbs = segments.map((seg, i) => {
    const href = "/dashboard/" + segments.slice(0, i + 1).join("/");
    return {
      href,
      label: ROUTE_LABEL[seg] ?? (/^\d+$/.test(seg) ? "Detail" : seg),
      isLast: i === segments.length - 1,
    };
  });

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
      <Link href="/dashboard" aria-label="Dashboard" className="flex h-6 items-center transition-colors hover:text-foreground">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {crumbs.map((c) => (
        <span key={c.href} className="flex items-center gap-1">
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          {c.isLast ? (
            <span aria-current="page" className="font-medium text-foreground">{c.label}</span>
          ) : LINKABLE.test(c.href) ? (
            <Link href={c.href} className="transition-colors hover:text-foreground">{c.label}</Link>
          ) : (
            <span>{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
