import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Crown, Medal } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { listWeights, ranking, type RankingRow } from "@/lib/data";
import { countActive, enumParam, paging, str } from "@/lib/params";
import { desimal, num } from "@/lib/format";
import type { KpiKey } from "@/lib/rules";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/dashboard/ui";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { Pagination } from "@/components/dashboard/Pagination";
import { ScoreRing } from "@/components/dashboard/ScoreRing";

const KPIS: { key: KpiKey; label: string; short: string; raw: (r: RankingRow) => string }[] = [
  { key: "target", label: "Capaian target", short: "Target", raw: (r) => `${Math.round(r.input.achievement)}%` },
  { key: "turnover", label: "Perputaran stok", short: "Putar", raw: (r) => `${desimal(r.input.turnover, 2)}×/bln` },
  { key: "opname", label: "Akurasi opname", short: "Opname", raw: (r) => `${desimal(r.input.opnameAccuracy)}%` },
  { key: "setoran", label: "Setoran tepat waktu", short: "Setor", raw: (r) => `${Math.round(r.input.onTimeSettlement)}%` },
  { key: "kerusakan", label: "Kerusakan rendah", short: "Rusak", raw: (r) => `${desimal(r.input.damageRatio)}% rusak` },
  { key: "pasar", label: "Potensi pasar", short: "Pasar", raw: (r) => `${desimal(r.input.marketRatio, 2)}× kapasitas` },
];

const STATUS_INFO = {
  HIJAU: { label: "Hijau", hint: "layak ekspansi", bar: "bg-success" },
  KUNING: { label: "Kuning", hint: "pantauan ketat", bar: "bg-warning" },
  MERAH: { label: "Merah", hint: "rekomendasi alih kelola", bar: "bg-destructive" },
} as const;

/** Latar sel peta panas: satu hue (primary), makin pekat makin tinggi skornya. */
function heat(score: number) {
  const pct = Math.round(8 + (Math.max(0, Math.min(100, score)) / 100) * 72);
  return { background: `color-mix(in oklab, var(--primary) ${pct}%, var(--card))`, color: pct > 48 ? "var(--primary-foreground)" : "var(--foreground)" };
}

async function RankingPage({ searchParams }: PageProps<"/dashboard/peringkat">) {
  await requirePermission("peringkat.lihat");
  const sp = await searchParams;
  const [all, weights] = await Promise.all([ranking(), listWeights()]);
  const w = Object.fromEntries(weights.map((x) => [x.key, x.weight]));
  const position = new Map(all.map((r, i) => [r.warehouse.id, i + 1]));

  const q = str(sp, "q")?.toLowerCase();
  const status = enumParam(sp, "status", ["HIJAU", "KUNING", "MERAH"] as const);
  const sortKey = enumParam(sp, "urut", KPIS.map((k) => k.key));
  const pg = paging(sp);
  const rows = all
    .filter((r) => (!q || `${r.warehouse.name} ${r.warehouse.region}`.toLowerCase().includes(q)) && (!status || r.status === status))
    .sort((a, b) => (sortKey ? b.scores[sortKey] - a.scores[sortKey] : b.score - a.score));
  const pageRows = rows.slice(pg.skip, pg.skip + pg.take);

  const counts = { HIJAU: 0, KUNING: 0, MERAH: 0 };
  for (const r of all) counts[r.status]++;
  const avg = all.length ? all.reduce((s, r) => s + r.score, 0) / all.length : 0;
  const podium = all.slice(0, 3);

  return (
    <>
      <PageHeader title="Peringkat gudang" description="Skor komposit 0–100 dari enam KPI berbobot, dihitung dari tiga bulan terakhir yang sudah ditutup." />

      {/* Podium tiga teratas; urutan tampil 2-1-3 di layar lebar */}
      <div className="mb-6 grid gap-4 md:grid-cols-3 md:items-end">
        {podium.map((r, i) => {
          const order = ["md:order-2", "md:order-1", "md:order-3"][i];
          const first = i === 0;
          return (
            <Link
              key={r.warehouse.id}
              href={`/dashboard/peringkat/${r.warehouse.id}`}
              className={cn(
                "group relative overflow-hidden rounded-card border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-dropdown",
                order,
                first ? "border-primary/40 md:pb-8 md:pt-7" : "border-transparent",
              )}
            >
              {first ? <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-gold to-primary" aria-hidden /> : null}
              <div className="flex items-center gap-4">
                <ScoreRing score={r.score} status={r.status} size={first ? 104 : 84} label="skor" />
                <div className="min-w-0">
                  <p className={cn("flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide", first ? "text-brand" : "text-muted-foreground")}>
                    {first ? <Crown className="h-4 w-4" aria-hidden /> : <Medal className="h-4 w-4" aria-hidden />}
                    Peringkat {i + 1}
                  </p>
                  <p className={cn("mt-1 truncate font-bold", first ? "text-lg" : "text-base")}>{r.warehouse.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{r.warehouse.region}</p>
                  <div className="mt-2"><StatusBadge status={r.status} /></div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card title="Sebaran status" description={`Rata-rata skor jaringan ${desimal(avg)} dari ${num(all.length)} gudang.`}>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Hijau ${counts.HIJAU}, Kuning ${counts.KUNING}, Merah ${counts.MERAH}`}>
            {(["HIJAU", "KUNING", "MERAH"] as const).map((s) =>
              counts[s] ? <div key={s} className={cn(STATUS_INFO[s].bar, "border-r-2 border-card last:border-r-0")} style={{ width: `${(counts[s] / all.length) * 100}%` }} /> : null,
            )}
          </div>
          <ul className="mt-4 space-y-2">
            {(["HIJAU", "KUNING", "MERAH"] as const).map((s) => (
              <li key={s}>
                <Link href={`/dashboard/peringkat?status=${s}`} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted">
                  <span className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 rounded-sm", STATUS_INFO[s].bar)} aria-hidden />
                    <span className="font-medium">{STATUS_INFO[s].label}</span>
                    <span className="text-muted-foreground">· {STATUS_INFO[s].hint}</span>
                  </span>
                  <span className="font-bold tabular-nums">{counts[s]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">Hijau ≥ 75, Kuning 55–74, Merah &lt; 55. Dua penalti eskalasi dalam tiga bulan langsung menjadikan Merah.</p>
        </Card>

        <Card title="Peta panas KPI" description="Skor tiap KPI (0–100). Makin pekat makin baik; angka di bawah kolom adalah bobotnya.">
          <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
            <table className="w-full min-w-[560px] border-separate border-spacing-1 text-sm">
              <caption className="sr-only">Peta panas skor KPI per gudang</caption>
              <thead>
                <tr>
                  <th scope="col" className="text-left text-xs font-medium text-muted-foreground">Gudang</th>
                  {KPIS.map((k) => (
                    <th key={k.key} scope="col" className="text-center text-xs font-medium text-muted-foreground" title={k.label}>
                      {k.short}
                      <span className="block text-2xs font-normal">bobot {w[k.key] ?? 0}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {all.map((r) => (
                  <tr key={r.warehouse.id}>
                    <th scope="row" className="whitespace-nowrap pr-2 text-left font-medium">{r.warehouse.name.replace(/^Gudang /, "")}</th>
                    {KPIS.map((k) => (
                      <td key={k.key} className="h-9 min-w-14 rounded-md text-center text-xs font-semibold tabular-nums" style={heat(r.scores[k.key])} title={`${k.label}: ${k.raw(r)}`}>
                        {Math.round(r.scores[k.key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <FilterForm active={countActive(sp, ["q", "status", "urut"])} resetHref="/dashboard/peringkat">
        <SearchField defaultValue={str(sp, "q")} placeholder="Nama gudang atau wilayah" />
        <SelectField name="status" label="Status" value={status} allLabel="Semua status" options={(["HIJAU", "KUNING", "MERAH"] as const).map((s) => ({ value: s, label: `${STATUS_INFO[s].label} · ${STATUS_INFO[s].hint}` }))} />
        <SelectField name="urut" label="Urutkan menurut" value={sortKey} allLabel="Skor komposit" options={KPIS.map((k) => ({ value: k.key, label: k.label }))} />
        <PerPageField value={pg.perPage} />
      </FilterForm>

      <Card title="Papan peringkat" description="Bilah tipis di tiap gudang menunjukkan skor enam KPI. Arahkan kursor untuk nilai mentahnya.">
        {pageRows.length === 0 ? (
          <Empty>Tidak ada gudang yang cocok dengan filter.</Empty>
        ) : (
          <ol className="divide-y divide-border">
            {pageRows.map((r) => {
              const pos = position.get(r.warehouse.id) ?? 0;
              return (
                <li key={r.warehouse.id} className="grid items-center gap-4 py-4 md:grid-cols-[3rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_auto]">
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold tabular-nums", pos <= 3 ? "bg-gold/20 text-brand" : "bg-muted text-muted-foreground")}>
                    {pos}
                  </span>
                  <div className="min-w-0">
                    <Link href={`/dashboard/peringkat/${r.warehouse.id}`} className="font-semibold hover:text-primary hover:underline">{r.warehouse.name}</Link>
                    <p className="text-xs text-muted-foreground">{r.warehouse.region}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <StatusBadge status={r.status} />
                      {r.escalations >= 2 ? <span className="text-xs font-medium text-destructive">{num(r.escalations)} eskalasi / 3 bln</span> : null}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-bold tabular-nums">{desimal(r.score)}</span>
                      <span className="text-xs text-muted-foreground">/ 100</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", STATUS_INFO[r.status].bar)} style={{ width: `${r.score}%` }} />
                    </div>
                  </div>
                  <ul className="grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-6 md:grid-cols-3 xl:grid-cols-6">
                    {KPIS.map((k) => (
                      <li key={k.key} title={`${k.label}: ${k.raw(r)} (skor ${Math.round(r.scores[k.key])})`}>
                        <div className="flex justify-between text-2xs text-muted-foreground">
                          <span>{k.short}</span>
                          <span className={cn("font-semibold tabular-nums", sortKey === k.key ? "text-primary" : "text-foreground")}>{Math.round(r.scores[k.key])}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${r.scores[k.key]}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/dashboard/peringkat/${r.warehouse.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    Evaluasi <ChevronRight className="h-4 w-4" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        <Pagination sp={sp} total={rows.length} page={pg.page} perPage={pg.perPage} unit="gudang" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/peringkat">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RankingPage {...props} />
    </Suspense>
  );
}
