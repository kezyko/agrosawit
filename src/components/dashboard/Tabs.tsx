import Link from "next/link";
import { cn } from "@/lib/utils";

/** Tab berbasis tautan (?tab=) agar bisa dibagikan dan tetap jalan tanpa JS. */
export function Tabs({ tabs, active }: { tabs: { key: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <nav aria-label="Bagian halaman" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "-mb-px flex h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors",
              on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.count !== undefined ? (
              <span className={cn("rounded-full px-2 py-0.5 text-2xs font-semibold", on ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                {t.count.toLocaleString("id-ID")}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
