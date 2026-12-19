import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import Link from "next/link";
import { AlertTriangle, Boxes, Clock, PackageX, Target, TrendingUp, Wallet } from "lucide-react";
import { GradientCard } from "@/components/admin/ui/gradient-card";
import { requireUser } from "@/lib/auth";
import { listWarehouses, overview, ranking } from "@/lib/data";
import { selectedWarehouse } from "@/lib/params";
import { bulan, desimal, num, rupiahRingkas, ton } from "@/lib/format";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/dashboard/ui";
import { DailySalesChart } from "@/components/dashboard/Charts";
import { FilterForm } from "@/components/dashboard/Filters";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";

async function OverviewPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const sp = await searchParams;
  const warehouseId = selectedWarehouse(user, sp);
  const isCentral = user.role !== "PENGELOLA";
  const [data, warehouses, rank] = await Promise.all([
    overview(warehouseId),
    isCentral ? listWarehouses() : Promise.resolve([]),
    isCentral ? ranking() : Promise.resolve([]),
  ]);
  const denied = sp.akses === "ditolak";

  return (
    <>
      <PageHeader
        title={user.role === "PENGELOLA" ? (user.warehouseName ?? "Gudang Anda") : "Ringkasan jaringan gudang"}
        description={`Posisi stok hari ini dan kinerja ${bulan(data.month)}.`}
      />
      {denied ? (
        <p role="alert" className="mb-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          Halaman tadi hanya untuk Manajemen Pusat atau Auditor.
        </p>
      ) : null}
      {isCentral ? (
        <FilterForm active={warehouseId ? 1 : 0} resetHref="/dashboard">
          <WarehouseSelect warehouses={warehouses} value={warehouseId} />
        </FilterForm>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GradientCard title="Stok fisik" value={`${num(data.totalBags)} karung`} sub={ton(data.totalTons)} icon={<Boxes className="h-4 w-4" />} />
        <GradientCard
          variant="olive"
          title={`Terjual ${bulan(data.month)}`}
          value={`${num(data.soldBags)} karung`}
          sub={`Omzet ${rupiahRingkas(data.revenue)}`}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <GradientCard
          variant={data.achievement >= 100 ? "primary" : data.warnings.length ? "gold" : "info"}
          title="Capaian target bulan ini"
          value={`${data.achievement}%`}
          sub={`Target ${num(data.targetBags)} karung`}
          icon={<Target className="h-4 w-4" />}
        />
        <GradientCard
          variant={data.openSettlementCount ? "danger" : "primary"}
          title="Setoran belum lunas"
          value={rupiahRingkas(data.openSettlementAmount)}
          sub={`${num(data.openSettlementCount)} tagihan`}
          icon={<Wallet className="h-4 w-4" />}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Karung terjual per hari" description="30 hari terakhir. Arahkan kursor ke batang untuk melihat omzet.">
          <DailySalesChart data={data.daily} />
        </Card>
        <Card title="Perlu perhatian">
          <ul className="space-y-3 text-sm">
            {data.warnings.map((w) => (
              <li key={w.warehouse.id} className="flex gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                <span>
                  <strong>{w.warehouse.name}</strong> diproyeksikan {num(w.projected)} dari {num(w.targetBags)} karung.
                  {w.level !== "aman" ? ` Peringatan ${w.level}: ` : " "}
                  perlu {num(w.neededPerDay)} karung/hari selama {w.daysLeft} hari lagi.
                </span>
              </li>
            ))}
            {data.lowStock.slice(0, 6).map((r) => (
              <li key={`low-${r.warehouse.id}-${r.product.id}`} className="flex gap-3">
                <PackageX className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                <span>
                  Stok <strong>{r.product.name}</strong> di {r.warehouse.name} tinggal {num(r.goodBags)} karung (batas {num(r.product.lowStockBags)}).
                </span>
              </li>
            ))}
            {data.aging.slice(0, 4).map((r) => (
              <li key={`age-${r.warehouse.id}-${r.product.id}`} className="flex gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  {num(r.agingBags)} karung <strong>{r.product.name}</strong> di {r.warehouse.name} mengendap {r.oldestAgingDays} hari.
                </span>
              </li>
            ))}
          </ul>
          {!data.warnings.length && !data.lowStock.length && !data.aging.length ? (
            <Empty>Tidak ada peringatan. Semua gudang di jalur target.</Empty>
          ) : null}
          <Link href="/dashboard/stok" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">
            Lihat detail stok
          </Link>
        </Card>
      </div>

      {isCentral && !warehouseId ? (
        <Card title="Peringkat gudang" className="mt-6" actions={<Link href="/dashboard/peringkat" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">Lihat semua</Link>}>
          <ol className="divide-y divide-border">
            {rank.map((r, i) => (
              <li key={r.warehouse.id} className="flex items-center gap-4 py-3">
                <span className="w-6 text-right text-lg font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                <Link href={`/dashboard/peringkat/${r.warehouse.id}`} className="min-w-0 flex-1 truncate font-semibold hover:text-primary">
                  {r.warehouse.name}
                </Link>
                <span className="text-lg font-semibold tabular-nums">{desimal(r.score)}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ol>
        </Card>
      ) : null}
    </>
  );
}

// Data dibaca per request; isi halaman mengalir di balik Suspense.
export default function Page(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OverviewPage {...props} />
    </Suspense>
  );
}
