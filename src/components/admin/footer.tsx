// Kredit DataDropX wajib tetap tampil dan bertaut (lisensi DropX Admin, syarat 2).

export function BrandCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs text-muted-foreground ${className}`}>
      Designed &amp; developed by{" "}
      <a href="https://datadropx.net" target="_blank" rel="noopener" className="font-semibold text-brand transition-colors hover:text-brand/80 hover:underline">
        DataDropX
      </a>{" "}
      &bull; Distributed by{" "}
      <a href="https://themewagon.com" target="_blank" rel="noopener" className="font-semibold text-brand transition-colors hover:text-brand/80 hover:underline">
        ThemeWagon
      </a>
      .
    </p>
  );
}

export function Footer() {
  return (
    <footer className="mt-8 flex flex-col gap-2 border-t border-border/80 pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between print:hidden">
      <span>&copy; 2026 AgroSawit · Dashboard Monitoring Gudang Pupuk</span>
      <BrandCredit />
    </footer>
  );
}
